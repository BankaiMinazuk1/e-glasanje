import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { polls, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { parseBody, parseQuery, route } from "@/lib/http";
import { insertQuestions, pollListColumns, pollValues, publishedFilter, statusFilter, toPollSummary } from "@/lib/polls";
import { getSessionUser, requireUser } from "@/lib/session";
import { pollInputSchema, pollListQuerySchema } from "@/lib/validation";
import type { Paginated, PollSummaryDto } from "@/shared/types";

/**
 * GET /api/polls: javne ankete (vidljive i gostima).
 * Query: q (pretraga), status, type, sort (newest|ending|popular), page, pageSize
 */
export const GET = route(async (req) => {
  const query = parseQuery(req, pollListQuerySchema);
  const user = await getSessionUser(req);

  const conditions: SQL[] = [eq(polls.accessMode, "PUBLIC"), publishedFilter];
  if (query.q) {
    const pattern = `%${query.q}%`;
    conditions.push(or(ilike(polls.title, pattern), ilike(polls.description, pattern))!);
  }
  if (query.status) conditions.push(statusFilter(query.status));
  if (query.type) conditions.push(eq(polls.type, query.type));
  const where = and(...conditions);

  const orderBy =
    query.sort === "ending"
      ? [asc(polls.endsAt)]
      : query.sort === "popular"
        ? [desc(pollListColumns.voteCount), desc(polls.createdAt)]
        : [desc(polls.createdAt)];

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(polls).where(where);

  const rows = await db
    .select({
      ...pollListColumns,
      ownerFirstName: users.firstName,
      ownerLastName: users.lastName,
      hasVoted: user
        ? sql<boolean>`EXISTS (SELECT 1 FROM participations pa WHERE pa.poll_id = "polls"."id" AND pa.user_id = ${user.id})`
        : sql<boolean>`false`,
    })
    .from(polls)
    .innerJoin(users, eq(users.id, polls.ownerId))
    .where(where)
    .orderBy(...orderBy)
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);

  const body: Paginated<PollSummaryDto> = {
    items: rows.map(toPollSummary),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
  return NextResponse.json(body);
});

/** POST /api/polls: kreiranje nove ankete (nacrt) sa pitanjima. Samo organizator i admin. */
export const POST = route(async (req) => {
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const input = await parseBody(req, pollInputSchema);

  const poll = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(polls)
      .values({ ...pollValues(input), status: "DRAFT", ownerId: user.id })
      .returning();
    await insertQuestions(tx, created.id, input.questions);
    await audit(
      { actorId: user.id, action: "POLL_CREATED", entityType: "poll", entityId: created.id, metadata: { title: created.title } },
      tx,
    );
    return created;
  });

  return NextResponse.json({ id: poll.id }, { status: 201 });
});
