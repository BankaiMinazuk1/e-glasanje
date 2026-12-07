import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { groupMembers, groups, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { groupColumns, loadManagedGroup, toGroupDto } from "@/lib/groups";
import { assertUuid, parseBody, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";
import { groupInputSchema } from "@/lib/validation";
import type { GroupDetailDto } from "@/shared/types";

/** GET /api/groups/:id: grupa sa članovima. */
export const GET = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Grupa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  await loadManagedGroup(id, user);

  const [row] = await db
    .select(groupColumns)
    .from(groups)
    .innerJoin(users, eq(users.id, groups.ownerId))
    .where(eq(groups.id, id));

  const members = await db
    .select({
      id: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      addedAt: groupMembers.createdAt,
    })
    .from(groupMembers)
    .innerJoin(users, eq(users.id, groupMembers.userId))
    .where(eq(groupMembers.groupId, id))
    .orderBy(asc(users.lastName), asc(users.firstName));

  const body: GroupDetailDto = {
    ...toGroupDto(row),
    members: members.map((m) => ({ ...m, addedAt: m.addedAt.toISOString() })),
  };
  return NextResponse.json(body);
});

/** PUT /api/groups/:id: izmena naziva i opisa. */
export const PUT = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Grupa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  await loadManagedGroup(id, user);
  const body = await parseBody(req, groupInputSchema);
  await db.update(groups).set({ name: body.name, description: body.description || null }).where(eq(groups.id, id));
  await audit({ actorId: user.id, action: "GROUP_UPDATED", entityType: "group", entityId: id });
  return NextResponse.json({ id });
});

/** DELETE /api/groups/:id: brisanje grupe (kaskadno se brišu članstva i pozivi te grupe). */
export const DELETE = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Grupa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const group = await loadManagedGroup(id, user);
  await db.delete(groups).where(eq(groups.id, id));
  await audit({ actorId: user.id, action: "GROUP_DELETED", entityType: "group", entityId: id, metadata: { name: group.name } });
  return NextResponse.json({ ok: true });
});
