import jwt, { type SignOptions } from "jsonwebtoken";
import type { UserRole } from "@/shared/types";

export const AUTH_COOKIE = "auth";

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("Nedostaje JWT_SECRET u .env fajlu");
  return secret;
}

export type JwtUserClaims = {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
};

export function signAuthToken(claims: JwtUserClaims): string {
  const expiresIn = (process.env.JWT_EXPIRES ?? "7d") as SignOptions["expiresIn"];
  return jwt.sign(claims, getSecret(), { algorithm: "HS256", expiresIn });
}

export function verifyAuthToken(token: string): JwtUserClaims {
  const payload = jwt.verify(token, getSecret(), { algorithms: ["HS256"] }) as jwt.JwtPayload &
    Partial<JwtUserClaims>;
  if (!payload?.sub || !payload.email) throw new Error("Neispravan token");
  return {
    sub: payload.sub,
    email: payload.email,
    name: payload.name ?? "",
    role: (payload.role ?? "VOTER") as UserRole,
  };
}

export function cookieOpts() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}
