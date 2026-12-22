import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { UserRole } from "@/shared/types";
import { AUTH_COOKIE, verifyAuthToken } from "./auth";
import { forbidden, unauthorized } from "./http";

export type SessionUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
};

export function readToken(req: Request): string | null {
  const cookieHeader = req.headers.get("cookie") ?? "";
  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === AUTH_COOKIE && rest.length) return decodeURIComponent(rest.join("="));
  }
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) return authHeader.slice(7).trim();
  return null;
}

export async function getSessionUser(req: Request): Promise<SessionUser | null> {
  const token = readToken(req);
  if (!token) return null;
  try {
    const claims = verifyAuthToken(token);
    const [u] = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        role: users.role,
        isBlocked: users.isBlocked,
      })
      .from(users)
      .where(eq(users.id, claims.sub));
    if (!u || u.isBlocked) return null;
    return { id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role };
  } catch {
    return null;
  }
}

export async function requireUser(req: Request, roles?: UserRole[]): Promise<SessionUser> {
  const user = await getSessionUser(req);
  if (!user) throw unauthorized();
  if (roles && !roles.includes(user.role)) throw forbidden();
  return user;
}

export const isAdmin = (u: SessionUser | null) => u?.role === "ADMIN";
