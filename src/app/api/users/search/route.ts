import { and, eq, ilike, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { parseQuery, route } from "@/lib/http";
import { requireUser } from "@/lib/session";

/** GET /api/users/search?q=: pretraga korisnika (za pozivanje u anketu i dodavanje u grupu). */
export const GET = route(async (req) => {
  await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const { q } = parseQuery(req, z.object({ q: z.string().trim().min(2).max(100) }));
  const pattern = `%${q}%`;
  const items = await db
    .select({ id: users.id, firstName: users.firstName, lastName: users.lastName, email: users.email })
    .from(users)
    .where(
      and(
        eq(users.isBlocked, false),
        or(ilike(users.email, pattern), ilike(users.firstName, pattern), ilike(users.lastName, pattern)),
      ),
    )
    .limit(10);
  return NextResponse.json({ items });
});
