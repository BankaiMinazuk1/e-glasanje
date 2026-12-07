import jwt, { type SignOptions } from "jsonwebtoken";
import type { UserRole } from "@/shared/types";

/** Ime kolačića u kome čuvamo JWT (kao u skripti predmeta). */
export const AUTH_COOKIE = "auth";

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("Nedostaje JWT_SECRET u .env fajlu");
  return secret;
}

/** Podaci (claims) koje upisujemo u token. */
export type JwtUserClaims = {
  sub: string; // subject: id korisnika (standardno JWT polje)
  email: string;
  name: string;
  role: UserRole;
};

/**
 * Pravi potpisan token. HS256 je simetričan algoritam: isti tajni ključ
 * služi i za potpisivanje i za proveru.
 */
export function signAuthToken(claims: JwtUserClaims): string {
  const expiresIn = (process.env.JWT_EXPIRES ?? "7d") as SignOptions["expiresIn"];
  return jwt.sign(claims, getSecret(), { algorithm: "HS256", expiresIn });
}

/** Proverava potpis i rok važenja; baca grešku ako token nije ispravan. */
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

/** Opcije kolačića u kome je token. */
export function cookieOpts() {
  return {
    httpOnly: true, // JavaScript u pregledaču ne može da pročita kolačić (zaštita od XSS krađe tokena)
    sameSite: "lax" as const, // ne šalje se uz zahteve sa drugih sajtova (zaštita od CSRF)
    secure: process.env.NODE_ENV === "production", // u produkciji samo preko HTTPS
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 dana, koliko i token
  };
}
