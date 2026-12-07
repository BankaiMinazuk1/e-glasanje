import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { route } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { toUserDto } from "@/lib/users";

/** GET /api/auth/me: trenutno prijavljeni korisnik ili { user: null }. */
export const GET = route(async (req) => {
  const session = await getSessionUser(req);
  if (!session) return NextResponse.json({ user: null });
  const [u] = await db.select().from(users).where(eq(users.id, session.id));
  return NextResponse.json({ user: u ? toUserDto(u) : null });
});
