import { and, desc, eq, ilike, sql, type SQL } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { parseQuery, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { paginationSchema } from "@/lib/validation";
import type { AuditLogDto } from "@/shared/types";

/** GET /api/admin/audit-logs: revizioni log sa filterom po radnji i straničenjem. */
export const GET = route(async (req) => {
  await requireUser(req, ["ADMIN"]);
  const query = parseQuery(
    req,
    paginationSchema.extend({
      action: z.string().trim().max(60).optional(),
      q: z.string().trim().max(100).optional(),
    }),
  );

  const conditions: SQL[] = [];
  if (query.action) conditions.push(eq(auditLogs.action, query.action));
  if (query.q) conditions.push(ilike(users.email, `%${query.q}%`));
  const where = conditions.length ? and(...conditions) : undefined;

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorId))
    .where(where);

  const rows = await db
    .select({
      log: auditLogs,
      actorId: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
    })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorId))
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);

  const items: AuditLogDto[] = rows.map((r) => ({
    id: r.log.id,
    action: r.log.action,
    entityType: r.log.entityType,
    entityId: r.log.entityId,
    metadata: r.log.metadata ?? null,
    createdAt: r.log.createdAt.toISOString(),
    actor: r.actorId ? { id: r.actorId, firstName: r.firstName!, lastName: r.lastName!, email: r.email! } : null,
  }));

  return NextResponse.json({
    items,
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  });
});
