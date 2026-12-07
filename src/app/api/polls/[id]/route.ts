import { count, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { participations, polls, questions } from "@/db/schema";
import { audit } from "@/lib/audit";
import { assertUuid, badRequest, parseBody, parseQuery, route } from "@/lib/http";
import { getPollDetail, insertQuestions, loadManagedPoll, loadViewablePoll, pollValues } from "@/lib/polls";
import { getSessionUser, requireUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";
import { pollInputSchema } from "@/lib/validation";

/** GET /api/polls/:id: detalji ankete sa pitanjima i pravima trenutnog korisnika. */
export const GET = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await getSessionUser(req);
  const { poll, access } = await loadViewablePoll(id, user);
  return NextResponse.json(await getPollDetail(poll, access));
});

/**
 * PUT /api/polls/:id: izmena ankete. Dozvoljena SAMO dok je anketa nacrt;
 * kada se objavi, pitanja se ne mogu menjati (da se ne bi menjalo nešto
 * na šta su ljudi već odgovarali).
 */
export const PUT = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const poll = await loadManagedPoll(id, user);
  if (poll.status !== "DRAFT") throw badRequest("Objavljena anketa se više ne može menjati.");

  const input = await parseBody(req, pollInputSchema);

  await db.transaction(async (tx) => {
    await tx
      .update(polls)
      .set({ ...pollValues(input), updatedAt: new Date() })
      .where(eq(polls.id, id));
    // najjednostavnije i najsigurnije: obrišemo stara pitanja (kaskadno i opcije) pa upišemo nova
    await tx.delete(questions).where(eq(questions.pollId, id));
    await insertQuestions(tx, id, input.questions);
    await audit({ actorId: user.id, action: "POLL_UPDATED", entityType: "poll", entityId: id }, tx);
  });

  return NextResponse.json({ id });
});

/**
 * DELETE /api/polls/:id: brisanje ankete.
 * Ako anketa već ima glasove, ne brišemo je nego ARHIVIRAMO (čuva se istorija).
 * Administrator može trajno da obriše i takvu anketu sa ?hard=true.
 */
export const DELETE = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const poll = await loadManagedPoll(id, user);
  const { hard } = parseQuery(req, z.object({ hard: z.enum(["true", "false"]).optional() }));

  const [{ votes }] = await db
    .select({ votes: count() })
    .from(participations)
    .where(eq(participations.pollId, id));

  if (votes > 0 && !(hard === "true" && user.role === "ADMIN")) {
    await db.update(polls).set({ status: "ARCHIVED", updatedAt: new Date() }).where(eq(polls.id, id));
    await audit({ actorId: user.id, action: "POLL_ARCHIVED", entityType: "poll", entityId: id, metadata: { title: poll.title } });
    return NextResponse.json({ archived: true });
  }

  await db.delete(polls).where(eq(polls.id, id));
  await audit({ actorId: user.id, action: "POLL_DELETED", entityType: "poll", entityId: id, metadata: { title: poll.title } });
  return NextResponse.json({ deleted: true });
});
