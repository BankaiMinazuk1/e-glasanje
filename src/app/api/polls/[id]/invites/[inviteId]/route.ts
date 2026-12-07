import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { pollInvites } from "@/db/schema";
import { audit } from "@/lib/audit";
import { assertUuid, badRequest, notFound, route } from "@/lib/http";
import { effectiveStatus, loadManagedPoll } from "@/lib/polls";
import { requireUser } from "@/lib/session";

type Params = { params: Promise<{ id: string; inviteId: string }> };

/** DELETE /api/polls/:id/invites/:inviteId: uklanjanje poziva (samo pre početka glasanja). */
export const DELETE = route<Params>(async (req, { params }) => {
  const { id, inviteId } = await params;
  assertUuid(id, "Anketa");
  assertUuid(inviteId, "Poziv");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const poll = await loadManagedPoll(id, user);

  const status = effectiveStatus(poll);
  if (status !== "DRAFT" && status !== "SCHEDULED") {
    throw badRequest("Pozivi se mogu uklanjati samo pre početka glasanja.");
  }

  const deleted = await db
    .delete(pollInvites)
    .where(and(eq(pollInvites.id, inviteId), eq(pollInvites.pollId, id)))
    .returning({ id: pollInvites.id });
  if (!deleted.length) throw notFound("Poziv ne postoji.");

  await audit({ actorId: user.id, action: "INVITE_REMOVED", entityType: "poll", entityId: id });
  return NextResponse.json({ ok: true });
});
