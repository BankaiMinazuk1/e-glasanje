import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { parseQuery, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { toUserDto } from "@/lib/users";
import { paginationSchema } from "@/lib/validation";
import { z } from "zod";

/** GET /api/admin/users: lista korisnika sa pretragom, filterom uloge i straničenjem. */
export const GET = route(async (req) => {
  await requireUser(req, ["ADMIN"]);
  const query = parseQuery(
    req,
    paginationSchema.extend({
      q: z.string().trim().max(100).optional(),
      role: z.enum(["VOTER", "ORGANIZER", "ADMIN"]).optional(),
      blocked: z.enum(["true", "false"]).optional(),
    }),
  );

  const conditions: SQL[] = [];
  if (query.q) {
    const p = `%${query.q}%`;
    conditions.push(or(ilike(users.email, p), ilike(users.firstName, p), ilike(users.lastName, p))!);
  }
  if (query.role) conditions.push(eq(users.role, query.role));
  if (query.blocked) conditions.push(eq(users.isBlocked, query.blocked === "true"));
  const where = conditions.length ? and(...conditions) : undefined;

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(users).where(where);
  const rows = await db
    .select({
      user: users,
      pollCount: sql<number>`(SELECT count(*)::int FROM polls p WHERE p.owner_id = "users"."id")`,
      voteCount: sql<number>`(SELECT count(*)::int FROM participations pa WHERE pa.user_id = "users"."id")`,
    })
    .from(users)
    .where(where)
    .orderBy(desc(users.createdAt))
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);

  return NextResponse.json({
    items: rows.map((r) => ({ ...toUserDto(r.user), pollCount: r.pollCount, voteCount: r.voteCount })),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  });
});
