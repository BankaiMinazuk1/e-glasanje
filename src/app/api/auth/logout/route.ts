import { NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/lib/auth";

/** POST /api/auth/logout: odjava; kolačić se postavlja da je već istekao, pa ga pregledač briše. */
export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
  return res;
}
