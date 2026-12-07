import { and, desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { polls, users } from "@/db/schema";
import { parseQuery, route } from "@/lib/http";
import { pollListColumns, publishedFilter, statusFilter, toPollSummary } from "@/lib/polls";
import { requireUser } from "@/lib/session";

/**
 * GET /api/polls/available: ankete relevantne za prijavljenog korisnika ("Moja glasanja"):
 *  - ograničene ankete na koje je pozvan (direktno ili preko grupe)
 *  - javne ankete u kojima je već glasao
 *  - javne ankete koje su u toku ili zakazane
 * Query: tab = active | upcoming | closed | all
 */
export const GET = route(async (req) => {
  const user = await requireUser(req);
  const { tab } = parseQuery(
    req,
    z.object({ tab: z.enum(["active", "upcoming", "closed", "all"]).default("all") }),
  );

  const invited = sql`EXISTS (
    SELECT 1 FROM poll_invites pi
    LEFT JOIN group_members gm ON gm.group_id = pi.group_id
    WHERE pi.poll_id = "polls"."id" AND (pi.user_id = ${user.id} OR gm.user_id = ${user.id})
  )`;
  const voted = sql`EXISTS (SELECT 1 FROM participations pa WHERE pa.poll_id = "polls"."id" AND pa.user_id = ${user.id})`;

  const relevant = sql`(
    (${polls.accessMode} = 'RESTRICTED' AND ${invited})
    OR (${polls.accessMode} = 'PUBLIC' AND (${voted} OR ${statusFilter("ACTIVE")} OR ${statusFilter("SCHEDULED")}))
  )`;

  const tabFilter =
    tab === "active"
      ? statusFilter("ACTIVE")
      : tab === "upcoming"
        ? statusFilter("SCHEDULED")
        : tab === "closed"
          ? statusFilter("CLOSED")
          : undefined;

  const rows = await db
    .select({
      ...pollListColumns,
      ownerFirstName: users.firstName,
      ownerLastName: users.lastName,
      hasVoted: sql<boolean>`${voted}`,
    })
    .from(polls)
    .innerJoin(users, eq(users.id, polls.ownerId))
    .where(and(publishedFilter, relevant, tabFilter))
    .orderBy(desc(polls.endsAt))
    .limit(100);

  return NextResponse.json({ items: rows.map(toPollSummary) });
});
