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

export const GET = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await getSessionUser(req);
  const { poll, access } = await loadViewablePoll(id, user);
  return NextResponse.json(await getPollDetail(poll, access));
});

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
    await tx.delete(questions).where(eq(questions.pollId, id));
    await insertQuestions(tx, id, input.questions);
    await audit({ actorId: user.id, action: "POLL_UPDATED", entityType: "poll", entityId: id }, tx);
  });

  return NextResponse.json({ id });
});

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
