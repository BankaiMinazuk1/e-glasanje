import { count, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { pollInvites, polls, questions } from "@/db/schema";
import { audit } from "@/lib/audit";
import { assertUuid, badRequest, route } from "@/lib/http";
import { loadManagedPoll } from "@/lib/polls";
import { publishPollEvent } from "@/lib/realtime";
import { requireUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";

/**
 * POST /api/polls/:id/publish: objava nacrta.
 * Ako je vreme početka već prošlo, anketa odmah postaje ACTIVE, inače SCHEDULED.
 */
export const POST = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const poll = await loadManagedPoll(id, user);

  if (poll.status !== "DRAFT") throw badRequest("Anketa je već objavljena.");
  const now = new Date();
  if (poll.endsAt <= now) throw badRequest("Vreme završetka je u prošlosti. Izmenite anketu pre objave.");

  const [{ n: questionCount }] = await db.select({ n: count() }).from(questions).where(eq(questions.pollId, id));
  if (questionCount === 0) throw badRequest("Anketa mora imati bar jedno pitanje.");

  if (poll.accessMode === "RESTRICTED") {
    const [{ n }] = await db.select({ n: count() }).from(pollInvites).where(eq(pollInvites.pollId, id));
    if (n === 0) throw badRequest("Ograničena anketa mora imati bar jednog pozvanog korisnika ili grupu.");
  }

  const status = poll.startsAt <= now ? "ACTIVE" : "SCHEDULED";
  await db.update(polls).set({ status, publishedAt: now, updatedAt: now }).where(eq(polls.id, id));
  await audit({ actorId: user.id, action: "POLL_PUBLISHED", entityType: "poll", entityId: id, metadata: { status } });
  publishPollEvent({ type: "status", pollId: id, status });

  return NextResponse.json({ status });
});
