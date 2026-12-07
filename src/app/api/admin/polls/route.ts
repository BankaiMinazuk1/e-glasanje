import { and, desc, eq, ilike, sql, type SQL } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { polls, users } from "@/db/schema";
import { parseQuery, route } from "@/lib/http";
import { pollListColumns, statusFilter, toPollSummary } from "@/lib/polls";
import { requireUser } from "@/lib/session";
import { paginationSchema } from "@/lib/validation";

/** GET /api/admin/polls: sve ankete u sistemu (moderacija). */
export const GET = route(async (req) => {
  await requireUser(req, ["ADMIN"]);
  const query = parseQuery(
    req,
    paginationSchema.extend({
      q: z.string().trim().max(100).optional(),
      status: z.enum(["DRAFT", "SCHEDULED", "ACTIVE", "CLOSED", "ARCHIVED"]).optional(),
    }),
  );

  const conditions: SQL[] = [];
  if (query.q) conditions.push(ilike(polls.title, `%${query.q}%`));
  if (query.status === "DRAFT" || query.status === "ARCHIVED") conditions.push(eq(polls.status, query.status));
  else if (query.status) conditions.push(statusFilter(query.status));
  const where = conditions.length ? and(...conditions) : undefined;

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(polls).where(where);
  const rows = await db
    .select({ ...pollListColumns, ownerFirstName: users.firstName, ownerLastName: users.lastName })
    .from(polls)
    .innerJoin(users, eq(users.id, polls.ownerId))
    .where(where)
    .orderBy(desc(polls.createdAt))
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);

  return NextResponse.json({
    items: rows.map(toPollSummary),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  });
});
