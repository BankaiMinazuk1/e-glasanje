import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { groups, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { groupColumns, toGroupDto } from "@/lib/groups";
import { parseBody, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { groupInputSchema } from "@/lib/validation";

/** GET /api/groups: moje grupe (administrator vidi sve). */
export const GET = route(async (req) => {
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const base = db.select(groupColumns).from(groups).innerJoin(users, eq(users.id, groups.ownerId));
  const rows =
    user.role === "ADMIN"
      ? await base.orderBy(desc(groups.createdAt))
      : await base.where(eq(groups.ownerId, user.id)).orderBy(desc(groups.createdAt));
  return NextResponse.json({ items: rows.map(toGroupDto) });
});

/** POST /api/groups: nova grupa. */
export const POST = route(async (req) => {
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const body = await parseBody(req, groupInputSchema);
  const [group] = await db
    .insert(groups)
    .values({ name: body.name, description: body.description || null, ownerId: user.id })
    .returning();
  await audit({ actorId: user.id, action: "GROUP_CREATED", entityType: "group", entityId: group.id, metadata: { name: group.name } });
  return NextResponse.json({ id: group.id }, { status: 201 });
});
