import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { parseBody, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { toUserDto } from "@/lib/users";
import { updateProfileSchema } from "@/lib/validation";

/** PATCH /api/users/me: izmena imena i prezimena. */
export const PATCH = route(async (req) => {
  const me = await requireUser(req);
  const body = await parseBody(req, updateProfileSchema);
  const [u] = await db
    .update(users)
    .set({ firstName: body.firstName, lastName: body.lastName })
    .where(eq(users.id, me.id))
    .returning();
  await audit({ actorId: me.id, action: "USER_UPDATED", entityType: "user", entityId: me.id });
  return NextResponse.json({ user: toUserDto(u) });
});
