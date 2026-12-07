import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { badRequest, parseBody, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { changePasswordSchema } from "@/lib/validation";

/** PATCH /api/users/me/password: promena lozinke (traži i trenutnu lozinku). */
export const PATCH = route(async (req) => {
  rateLimit(req, "password", 10, 60_000);
  const me = await requireUser(req);
  const body = await parseBody(req, changePasswordSchema);

  const [u] = await db.select().from(users).where(eq(users.id, me.id));
  const ok = await bcrypt.compare(body.currentPassword, u.passHash);
  if (!ok) throw badRequest("Trenutna lozinka nije tačna.", { currentPassword: "Trenutna lozinka nije tačna." });

  await db.update(users).set({ passHash: await bcrypt.hash(body.newPassword, 12) }).where(eq(users.id, me.id));
  await audit({ actorId: me.id, action: "USER_PASSWORD_CHANGED", entityType: "user", entityId: me.id });
  return NextResponse.json({ ok: true });
});
