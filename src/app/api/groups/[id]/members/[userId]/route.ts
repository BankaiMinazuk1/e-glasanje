import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { groupMembers } from "@/db/schema";
import { audit } from "@/lib/audit";
import { loadManagedGroup } from "@/lib/groups";
import { assertUuid, notFound, route } from "@/lib/http";
import { requireUser } from "@/lib/session";

type Params = { params: Promise<{ id: string; userId: string }> };

/** DELETE /api/groups/:id/members/:userId: uklanjanje člana iz grupe. */
export const DELETE = route<Params>(async (req, { params }) => {
  const { id, userId } = await params;
  assertUuid(id, "Grupa");
  assertUuid(userId, "Korisnik");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  await loadManagedGroup(id, user);
  const deleted = await db
    .delete(groupMembers)
    .where(and(eq(groupMembers.groupId, id), eq(groupMembers.userId, userId)))
    .returning({ userId: groupMembers.userId });
  if (!deleted.length) throw notFound("Korisnik nije član grupe.");
  await audit({ actorId: user.id, action: "GROUP_MEMBER_REMOVED", entityType: "group", entityId: id, metadata: { userId } });
  return NextResponse.json({ ok: true });
});
