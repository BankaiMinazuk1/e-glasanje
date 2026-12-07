import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { AUTH_COOKIE, cookieOpts, signAuthToken } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { conflict, isUniqueViolation, parseBody, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { toUserDto } from "@/lib/users";
import { registerSchema } from "@/lib/validation";

/**
 * POST /api/auth/register: registracija novog korisnika (uloga VOTER).
 * Tok: validacija → provera da email nije zauzet → heširanje lozinke →
 * upis u bazu → potpisivanje JWT-a → postavljanje kolačića.
 */
export const POST = route(async (req) => {
  rateLimit(req, "register", 10, 60_000);
  const body = await parseBody(req, registerSchema);

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, body.email));
  if (existing) throw conflict("Nalog sa ovom email adresom već postoji.");

  // bcrypt: so (salt) + 12 rundi; heš se ne može "dešifrovati", samo uporediti
  const passHash = await bcrypt.hash(body.password, 12);

  let user;
  try {
    [user] = await db
      .insert(users)
      .values({ firstName: body.firstName, lastName: body.lastName, email: body.email, passHash })
      .returning();
  } catch (err) {
    // ako dva zahteva istovremeno registruju isti email, baza (UNIQUE) odbija drugi
    if (isUniqueViolation(err)) throw conflict("Nalog sa ovom email adresom već postoji.");
    throw err;
  }

  await audit({ actorId: user.id, action: "USER_REGISTERED", entityType: "user", entityId: user.id });

  const token = signAuthToken({
    sub: user.id,
    email: user.email,
    name: `${user.firstName} ${user.lastName}`,
    role: user.role,
  });
  const res = NextResponse.json({ user: toUserDto(user), token }, { status: 201 });
  res.cookies.set(AUTH_COOKIE, token, cookieOpts());
  return res;
});
