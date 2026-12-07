import { desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { groups, pollInvites, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { assertUuid, badRequest, conflict, isUniqueViolation, notFound, parseBody, route } from "@/lib/http";
import { effectiveStatus, loadManagedPoll } from "@/lib/polls";
import { requireUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";
import { inviteInputSchema } from "@/lib/validation";
import type { InviteDto } from "@/shared/types";

/** GET /api/polls/:id/invites: lista pozvanih korisnika i grupa. */
export const GET = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  await loadManagedPoll(id, user);

  const rows = await db
    .select({
      id: pollInvites.id,
      createdAt: pollInvites.createdAt,
      userId: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      groupId: groups.id,
      groupName: groups.name,
      memberCount: sql<number>`(SELECT count(*)::int FROM group_members gm WHERE gm.group_id = "groups"."id")`,
    })
    .from(pollInvites)
    .leftJoin(users, eq(users.id, pollInvites.userId))
    .leftJoin(groups, eq(groups.id, pollInvites.groupId))
    .where(eq(pollInvites.pollId, id))
    .orderBy(desc(pollInvites.createdAt));

  const items: InviteDto[] = rows.map((r) => ({
    id: r.id,
    createdAt: r.createdAt.toISOString(),
    user: r.userId ? { id: r.userId, firstName: r.firstName!, lastName: r.lastName!, email: r.email! } : null,
    group: r.groupId ? { id: r.groupId, name: r.groupName!, memberCount: Number(r.memberCount) } : null,
  }));
  return NextResponse.json({ items });
});

/** POST /api/polls/:id/invites: poziva korisnika (po emailu) ili celu grupu. */
export const POST = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const poll = await loadManagedPoll(id, user);
  const status = effectiveStatus(poll);
  if (status === "CLOSED" || status === "ARCHIVED") throw badRequest("Anketa je završena.");

  const body = await parseBody(req, inviteInputSchema);
  let values: { pollId: string; userId?: string; groupId?: string };

  if (body.email) {
    const [target] = await db.select().from(users).where(eq(users.email, body.email));
    if (!target) throw notFound("Korisnik sa tom email adresom ne postoji.");
    if (target.isBlocked) throw badRequest("Korisnik je blokiran.");
    values = { pollId: id, userId: target.id };
  } else {
    const [group] = await db.select().from(groups).where(eq(groups.id, body.groupId!));
    if (!group) throw notFound("Grupa ne postoji.");
    if (group.ownerId !== user.id && user.role !== "ADMIN") throw notFound("Grupa ne postoji.");
    values = { pollId: id, groupId: group.id };
  }

  try {
    const [invite] = await db.insert(pollInvites).values(values).returning();
    await audit({
      actorId: user.id,
      action: "INVITE_ADDED",
      entityType: "poll",
      entityId: id,
      metadata: { userId: values.userId, groupId: values.groupId },
    });
    return NextResponse.json({ id: invite.id }, { status: 201 });
  } catch (err) {
    if (isUniqueViolation(err)) throw conflict("Već je pozvan(a).");
    throw err;
  }
});
