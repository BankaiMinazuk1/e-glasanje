import { and, desc, eq, ilike, ne, type SQL } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { polls, users } from "@/db/schema";
import { parseQuery, route } from "@/lib/http";
import { pollListColumns, statusFilter, toPollSummary } from "@/lib/polls";
import { requireUser } from "@/lib/session";

/** GET /api/polls/mine: ankete koje je kreirao prijavljeni organizator. */
export const GET = route(async (req) => {
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const query = parseQuery(
    req,
    z.object({
      q: z.string().trim().max(100).optional(),
      status: z.enum(["DRAFT", "SCHEDULED", "ACTIVE", "CLOSED", "ARCHIVED"]).optional(),
    }),
  );

  const conditions: SQL[] = [eq(polls.ownerId, user.id)];
  if (query.q) conditions.push(ilike(polls.title, `%${query.q}%`));
  if (query.status === "DRAFT" || query.status === "ARCHIVED") conditions.push(eq(polls.status, query.status));
  else if (query.status) conditions.push(statusFilter(query.status));
  else conditions.push(ne(polls.status, "ARCHIVED"));

  const rows = await db
    .select({ ...pollListColumns, ownerFirstName: users.firstName, ownerLastName: users.lastName })
    .from(polls)
    .innerJoin(users, eq(users.id, polls.ownerId))
    .where(and(...conditions))
    .orderBy(desc(polls.createdAt))
    .limit(200);

  return NextResponse.json({ items: rows.map(toPollSummary) });
});
