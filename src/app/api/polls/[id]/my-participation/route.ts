import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { participations } from "@/db/schema";
import { assertUuid, route } from "@/lib/http";
import { loadViewablePoll } from "@/lib/polls";
import { requireUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";

/** GET /api/polls/:id/my-participation: da li je prijavljeni korisnik glasao i kada. */
export const GET = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await requireUser(req);
  await loadViewablePoll(id, user);
  const [p] = await db
    .select({ votedAt: participations.votedAt })
    .from(participations)
    .where(and(eq(participations.pollId, id), eq(participations.userId, user.id)));
  return NextResponse.json({ hasVoted: !!p, votedAt: p?.votedAt.toISOString() ?? null });
});
