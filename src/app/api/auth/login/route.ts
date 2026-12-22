import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { AUTH_COOKIE, cookieOpts, signAuthToken } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { HttpError, parseBody, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { toUserDto } from "@/lib/users";
import { loginSchema } from "@/lib/validation";

let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hash("lazna-lozinka-za-merenje-vremena", 12));

export const POST = route(async (req) => {
  rateLimit(req, "login", 10, 60_000);
  const { email, password } = await parseBody(req, loginSchema);

  const [user] = await db.select().from(users).where(eq(users.email, email));
  const ok = await bcrypt.compare(password, user?.passHash ?? (await getDummyHash()));

  if (!user || !ok) {
    if (user) await audit({ actorId: user.id, action: "USER_LOGIN_FAILED", entityType: "user", entityId: user.id });
    throw new HttpError(401, "INVALID_CREDENTIALS", "Pogrešan email ili lozinka.");
  }
  if (user.isBlocked) {
    throw new HttpError(403, "ACCOUNT_BLOCKED", "Vaš nalog je blokiran. Obratite se administratoru.");
  }

  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await audit({ actorId: user.id, action: "USER_LOGIN", entityType: "user", entityId: user.id });

  const token = signAuthToken({
    sub: user.id,
    email: user.email,
    name: `${user.firstName} ${user.lastName}`,
    role: user.role,
  });
  const res = NextResponse.json({ user: toUserDto(user), token });
  res.cookies.set(AUTH_COOKIE, token, cookieOpts());
  return res;
});
