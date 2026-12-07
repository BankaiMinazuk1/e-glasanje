import { and, asc, count, countDistinct, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { answers, ballots, polls } from "@/db/schema";
import type { PollResultsDto, QuestionResultDto } from "@/shared/types";
import { effectiveStatus } from "./polls";

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Broj korisnika sa pravom glasa u ograničenoj anketi: direktno pozvani ∪ članovi pozvanih grupa. */
export async function countEligible(pollId: string): Promise<number> {
  const result = await db.execute<{ n: number }>(sql`
    SELECT count(DISTINCT uid)::int AS n FROM (
      SELECT pi.user_id AS uid FROM poll_invites pi WHERE pi.poll_id = ${pollId} AND pi.user_id IS NOT NULL
      UNION
      SELECT gm.user_id AS uid FROM poll_invites pi
        JOIN group_members gm ON gm.group_id = pi.group_id
      WHERE pi.poll_id = ${pollId}
    ) t
  `);
  return Number(result.rows[0]?.n ?? 0);
}

/**
 * Računa zbirne rezultate ankete. Sve se sabira u bazi agregatnim upitima (GROUP BY),
 * pa brzina ne zavisi mnogo od broja glasova. Pojedinačni listići se ne vraćaju.
 */
export async function computeResults(pollId: string): Promise<PollResultsDto> {
  const poll = await db.query.polls.findFirst({
    where: eq(polls.id, pollId),
    with: {
      questions: {
        orderBy: (q, { asc }) => [asc(q.position)],
        with: { options: { orderBy: (o, { asc }) => [asc(o.position)] } },
      },
    },
  });
  if (!poll) throw new Error("Anketa ne postoji");

  const questionIds = poll.questions.map((q) => q.id);

  // 1) ukupan broj listića
  const [{ total }] = await db.select({ total: count() }).from(ballots).where(eq(ballots.pollId, pollId));

  // 2) agregacija odgovora: koliko puta je koja (opcija, rang, ocena) izabrana po pitanju
  const grouped = questionIds.length
    ? await db
        .select({
          questionId: answers.questionId,
          optionId: answers.optionId,
          rank: answers.rank,
          numericValue: answers.numericValue,
          n: count(),
        })
        .from(answers)
        .where(and(inArray(answers.questionId, questionIds), sql`${answers.textValue} IS NULL`))
        .groupBy(answers.questionId, answers.optionId, answers.rank, answers.numericValue)
    : [];

  // 3) koliko listića je odgovorilo na svako pitanje (neobavezna pitanja mogu biti preskočena)
  const answered = questionIds.length
    ? await db
        .select({ questionId: answers.questionId, n: countDistinct(answers.ballotId) })
        .from(answers)
        .where(inArray(answers.questionId, questionIds))
        .groupBy(answers.questionId)
    : [];
  const answeredMap = new Map(answered.map((a) => [a.questionId, Number(a.n)]));

  // 4) tekstualni odgovori; kod anonimnih anketa izmešani, da redosled ne otkrije ko je šta napisao
  const textQuestionIds = poll.questions.filter((q) => q.type === "TEXT").map((q) => q.id);
  const texts = textQuestionIds.length
    ? await db
        .select({ questionId: answers.questionId, text: answers.textValue })
        .from(answers)
        .where(and(inArray(answers.questionId, textQuestionIds), isNotNull(answers.textValue)))
        .orderBy(poll.isAnonymous ? sql`random()` : asc(answers.id))
        .limit(1000)
    : [];

  const questionsResult: QuestionResultDto[] = poll.questions.map((q) => {
    const rows = grouped.filter((g) => g.questionId === q.id);
    const answeredCount = answeredMap.get(q.id) ?? 0;

    if (q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE") {
      return {
        questionId: q.id,
        type: q.type,
        text: q.text,
        answeredCount,
        options: q.options.map((o) => {
          const c = rows.filter((r) => r.optionId === o.id).reduce((s, r) => s + Number(r.n), 0);
          return {
            optionId: o.id,
            text: o.text,
            count: c,
            percent: answeredCount ? round1((c / answeredCount) * 100) : 0,
          };
        }),
      };
    }

    if (q.type === "RANKING") {
      const n = q.options.length;
      const ranking = q.options
        .map((o) => {
          const optRows = rows.filter((r) => r.optionId === o.id && r.rank != null);
          // Borda: 1. mesto = n bodova, 2. mesto = n-1, ..., poslednje = 1
          const points = optRows.reduce((s, r) => s + (n - (r.rank as number) + 1) * Number(r.n), 0);
          const times = optRows.reduce((s, r) => s + Number(r.n), 0);
          const rankSum = optRows.reduce((s, r) => s + (r.rank as number) * Number(r.n), 0);
          return {
            optionId: o.id,
            text: o.text,
            points,
            averageRank: times ? round1(rankSum / times) : null,
          };
        })
        .sort((a, b) => b.points - a.points);
      return { questionId: q.id, type: "RANKING", text: q.text, answeredCount, ranking };
    }

    if (q.type === "RATING") {
      const min = q.scaleMin ?? 1;
      const max = q.scaleMax ?? 5;
      const distribution = [];
      let sum = 0;
      let cnt = 0;
      for (let v = min; v <= max; v++) {
        const c = rows.filter((r) => r.numericValue === v).reduce((s, r) => s + Number(r.n), 0);
        distribution.push({ value: v, count: c });
        sum += v * c;
        cnt += c;
      }
      return {
        questionId: q.id,
        type: "RATING",
        text: q.text,
        answeredCount,
        scaleMin: min,
        scaleMax: max,
        scaleMinLabel: q.scaleMinLabel,
        scaleMaxLabel: q.scaleMaxLabel,
        average: cnt ? Math.round((sum / cnt) * 100) / 100 : null,
        distribution,
      };
    }

    return {
      questionId: q.id,
      type: "TEXT",
      text: q.text,
      answeredCount,
      answers: texts.filter((t) => t.questionId === q.id).map((t) => t.text as string),
    };
  });

  const eligibleCount = poll.accessMode === "RESTRICTED" ? await countEligible(pollId) : null;
  const totalVotes = Number(total);

  return {
    pollId,
    status: effectiveStatus(poll),
    totalVotes,
    eligibleCount,
    turnoutPercent: eligibleCount ? round1((totalVotes / eligibleCount) * 100) : null,
    questions: questionsResult,
    generatedAt: new Date().toISOString(),
  };
}

/** Pravi CSV fajl sa rezultatima (separator ";" da bi se lepo otvorio u Excelu sa srpskim podešavanjima). */
export function resultsToCsv(title: string, r: PollResultsDto): string {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines: string[] = [];
  lines.push([esc("Anketa"), esc(title)].join(";"));
  lines.push([esc("Ukupno glasova"), r.totalVotes].join(";"));
  if (r.eligibleCount !== null) {
    lines.push([esc("Pravo glasa"), r.eligibleCount].join(";"));
    lines.push([esc("Izlaznost %"), r.turnoutPercent ?? 0].join(";"));
  }
  lines.push("");
  r.questions.forEach((q, i) => {
    lines.push([esc(`${i + 1}. ${q.text}`), esc(`Odgovora: ${q.answeredCount}`)].join(";"));
    if (q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE") {
      lines.push([esc("Opcija"), esc("Glasova"), esc("%")].join(";"));
      q.options.forEach((o) => lines.push([esc(o.text), o.count, o.percent].join(";")));
    } else if (q.type === "RANKING") {
      lines.push([esc("Opcija"), esc("Borda bodovi"), esc("Prosečan rang")].join(";"));
      q.ranking.forEach((o) => lines.push([esc(o.text), o.points, o.averageRank ?? ""].join(";")));
    } else if (q.type === "RATING") {
      lines.push([esc("Ocena"), esc("Broj")].join(";"));
      q.distribution.forEach((d) => lines.push([d.value, d.count].join(";")));
      lines.push([esc("Prosek"), q.average ?? ""].join(";"));
    } else if (q.type === "TEXT") {
      lines.push(esc("Odgovori"));
      q.answers.forEach((a) => lines.push(esc(a)));
    }
    lines.push("");
  });
  // BOM na početku da Excel prepozna UTF-8 (č, ć, š, ž, đ)
  return "﻿" + lines.join("\r\n");
}
