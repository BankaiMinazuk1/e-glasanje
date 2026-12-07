import { eq } from "drizzle-orm";
import { db } from "@/db";
import { answers, ballots, participations, polls } from "@/db/schema";
import type { SessionUser } from "./session";
import type { VoteInput } from "./validation";
import { badRequest, conflict, forbidden, isUniqueViolation, notFound } from "./http";
import { effectiveStatus, getPollAccess } from "./polls";
import { audit } from "./audit";
import { computeResults } from "./results";
import { publishPollEvent } from "./realtime";

type AnswerRow = typeof answers.$inferInsert;

/**
 * Predaja glasa: srce aplikacije.
 *
 * Koraci:
 *  1. provera prava (prijava, pristup, rok, da li je već glasao)
 *  2. provera svakog odgovora prema tipu pitanja
 *  3. JEDNA TRANSAKCIJA: upis učešća + listića + odgovora
 *     - jedinstveni ključ (poll_id, user_id) u "participations" sprečava drugi glas,
 *       čak i ako dva zahteva stignu u istoj milisekundi
 *     - kod anonimne ankete listić nema voter_id ni vreme, pa se ne može povezati sa korisnikom
 *  4. posle uspeha: novi rezultati se šalju svima koji prate anketu
 */
export async function castVote(pollId: string, user: SessionUser, input: VoteInput) {
  const poll = await db.query.polls.findFirst({
    where: eq(polls.id, pollId),
    with: {
      questions: {
        orderBy: (q, { asc }) => [asc(q.position)],
        with: { options: true },
      },
    },
  });
  if (!poll) throw notFound("Anketa ne postoji.");

  // --- 1. prava ---
  const access = await getPollAccess(poll, user);
  if (!access.canView) throw notFound("Anketa ne postoji.");
  if (access.hasVoted) throw conflict("Već ste glasali u ovoj anketi.");
  if (!access.canVote) throw forbidden(access.voteBlockedReason ?? "Ne možete da glasate.");

  // --- 2. validacija odgovora ---
  const byQuestion = new Map(input.answers.map((a) => [a.questionId, a]));
  for (const a of input.answers) {
    if (!poll.questions.some((q) => q.id === a.questionId)) {
      throw badRequest("Odgovor se odnosi na pitanje koje nije u ovoj anketi.");
    }
  }

  const rows: Omit<AnswerRow, "ballotId">[] = [];
  const fieldErrors: Record<string, string> = {};

  for (const q of poll.questions) {
    const a = byQuestion.get(q.id);
    const optionIds = new Set(q.options.map((o) => o.id));
    const fail = (msg: string) => {
      fieldErrors[q.id] = msg;
    };

    switch (q.type) {
      case "SINGLE_CHOICE": {
        if (!a?.optionId) {
          if (q.isRequired) fail("Izaberite jednu opciju.");
          break;
        }
        if (!optionIds.has(a.optionId)) {
          fail("Izabrana opcija ne postoji.");
          break;
        }
        rows.push({ questionId: q.id, optionId: a.optionId });
        break;
      }
      case "MULTIPLE_CHOICE": {
        const chosen = [...new Set(a?.optionIds ?? [])];
        if (chosen.length === 0) {
          if (q.isRequired) fail("Izaberite bar jednu opciju.");
          break;
        }
        if (chosen.some((id) => !optionIds.has(id))) {
          fail("Izabrana opcija ne postoji.");
          break;
        }
        const min = q.minChoices ?? 1;
        const max = q.maxChoices ?? q.options.length;
        if (chosen.length < min) fail(`Izaberite najmanje ${min}.`);
        else if (chosen.length > max) fail(`Možete izabrati najviše ${max}.`);
        else chosen.forEach((optionId) => rows.push({ questionId: q.id, optionId }));
        break;
      }
      case "RANKING": {
        const order = a?.optionIds ?? [];
        if (order.length === 0) {
          if (q.isRequired) fail("Poređajte opcije.");
          break;
        }
        // rangiranje mora sadržati SVE opcije tačno jednom
        if (order.length !== optionIds.size || new Set(order).size !== order.length || order.some((id) => !optionIds.has(id))) {
          fail("Rangiranje mora sadržati sve opcije tačno jednom.");
          break;
        }
        order.forEach((optionId, i) => rows.push({ questionId: q.id, optionId, rank: i + 1 }));
        break;
      }
      case "RATING": {
        if (a?.value === undefined || a.value === null) {
          if (q.isRequired) fail("Izaberite ocenu.");
          break;
        }
        const min = q.scaleMin ?? 1;
        const max = q.scaleMax ?? 5;
        if (a.value < min || a.value > max) {
          fail(`Ocena mora biti između ${min} i ${max}.`);
          break;
        }
        rows.push({ questionId: q.id, numericValue: a.value });
        break;
      }
      case "TEXT": {
        const text = a?.text?.trim() ?? "";
        if (!text) {
          if (q.isRequired) fail("Unesite odgovor.");
          break;
        }
        const max = q.maxLength ?? 1000;
        if (text.length > max) {
          fail(`Odgovor može imati najviše ${max} znakova.`);
          break;
        }
        rows.push({ questionId: q.id, textValue: text });
        break;
      }
    }
  }

  if (Object.keys(fieldErrors).length) {
    throw badRequest("Proverite odgovore.", fieldErrors);
  }

  // --- 3. transakcija ---
  const now = new Date();
  try {
    await db.transaction(async (tx) => {
      // ponovna provera roka unutar transakcije (glas koji stigne tačno na isteku se odbija)
      if (effectiveStatus(poll, new Date()) !== "ACTIVE") throw forbidden("Glasanje je završeno.");

      await tx.insert(participations).values({ pollId: poll.id, userId: user.id, votedAt: now });

      const [ballot] = await tx
        .insert(ballots)
        .values({
          pollId: poll.id,
          voterId: poll.isAnonymous ? null : user.id,
          createdAt: poll.isAnonymous ? null : now,
        })
        .returning({ id: ballots.id });

      if (rows.length) {
        await tx.insert(answers).values(rows.map((r) => ({ ...r, ballotId: ballot.id })));
      }

      await audit(
        { actorId: user.id, action: "VOTE_CAST", entityType: "poll", entityId: poll.id },
        tx,
      );
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw conflict("Već ste glasali u ovoj anketi.");
    throw err;
  }

  // --- 4. rezultati u realnom vremenu ---
  const results = await computeResults(poll.id);
  publishPollEvent({ type: "results", pollId: poll.id, status: results.status, results });

  return { ok: true, votedAt: now.toISOString() };
}
