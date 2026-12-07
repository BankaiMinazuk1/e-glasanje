import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { assertUuid, badRequest, notFound, parseBody, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { toUserDto, type IdParams } from "@/lib/users";
import { adminUpdateUserSchema } from "@/lib/validation";

/** PATCH /api/admin/users/:id: promena uloge i blokiranje ili deblokiranje. */
export const PATCH = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Korisnik");
  const admin = await requireUser(req, ["ADMIN"]);
  const body = await parseBody(req, adminUpdateUserSchema);
  if (id === admin.id) throw badRequest("Ne možete menjati sopstvenu ulogu ili blokirati sebe.");

  const [target] = await db.select().from(users).where(eq(users.id, id));
  if (!target) throw notFound("Korisnik ne postoji.");

  const [updated] = await db
    .update(users)
    .set({
      ...(body.role !== undefined ? { role: body.role } : {}),
      ...(body.isBlocked !== undefined ? { isBlocked: body.isBlocked } : {}),
    })
    .where(eq(users.id, id))
    .returning();

  if (body.role !== undefined && body.role !== target.role) {
    await audit({ actorId: admin.id, action: "USER_ROLE_CHANGED", entityType: "user", entityId: id, metadata: { from: target.role, to: body.role } });
  }
  if (body.isBlocked !== undefined && body.isBlocked !== target.isBlocked) {
    await audit({ actorId: admin.id, action: body.isBlocked ? "USER_BLOCKED" : "USER_UNBLOCKED", entityType: "user", entityId: id });
  }
  return NextResponse.json({ user: toUserDto(updated) });
});

/** DELETE /api/admin/users/:id: brisanje korisnika (njegove ankete i grupe se brišu kaskadno). */
export const DELETE = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Korisnik");
  const admin = await requireUser(req, ["ADMIN"]);
  if (id === admin.id) throw badRequest("Ne možete obrisati sopstveni nalog.");
  const deleted = await db.delete(users).where(eq(users.id, id)).returning({ email: users.email });
  if (!deleted.length) throw notFound("Korisnik ne postoji.");
  await audit({ actorId: admin.id, action: "USER_DELETED", entityType: "user", entityId: id, metadata: { email: deleted[0].email } });
  return NextResponse.json({ ok: true });
});
