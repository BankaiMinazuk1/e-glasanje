import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { groupMembers, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { loadManagedGroup } from "@/lib/groups";
import { assertUuid, badRequest, conflict, isUniqueViolation, notFound, parseBody, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";
import { addMemberSchema } from "@/lib/validation";

/** POST /api/groups/:id/members: dodavanje člana po email adresi. */
export const POST = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Grupa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  await loadManagedGroup(id, user);
  const { email } = await parseBody(req, addMemberSchema);

  const [target] = await db.select().from(users).where(eq(users.email, email));
  if (!target) throw notFound("Korisnik sa tom email adresom ne postoji.");
  if (target.isBlocked) throw badRequest("Korisnik je blokiran.");

  try {
    await db.insert(groupMembers).values({ groupId: id, userId: target.id });
  } catch (err) {
    if (isUniqueViolation(err)) throw conflict("Korisnik je već član grupe.");
    throw err;
  }
  await audit({ actorId: user.id, action: "GROUP_MEMBER_ADDED", entityType: "group", entityId: id, metadata: { userId: target.id } });
  return NextResponse.json({ ok: true }, { status: 201 });
});
