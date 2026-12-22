import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { polls } from "@/db/schema";
import { audit } from "@/lib/audit";
import { assertUuid, badRequest, route } from "@/lib/http";
import { effectiveStatus, loadManagedPoll } from "@/lib/polls";
import { publishPollEvent } from "@/lib/realtime";
import { computeResults } from "@/lib/results";
import { requireUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";

export const POST = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const poll = await loadManagedPoll(id, user);

  const status = effectiveStatus(poll);
  if (status !== "ACTIVE" && status !== "SCHEDULED") {
    throw badRequest("Može se zatvoriti samo objavljena anketa koja još traje.");
  }

  const now = new Date();
  await db.update(polls).set({ status: "CLOSED", closedAt: now, updatedAt: now }).where(eq(polls.id, id));
  await audit({ actorId: user.id, action: "POLL_CLOSED", entityType: "poll", entityId: id });

  publishPollEvent({ type: "status", pollId: id, status: "CLOSED" });
  const results = await computeResults(id);
  publishPollEvent({ type: "results", pollId: id, status: "CLOSED", results });

  return NextResponse.json({ status: "CLOSED" });
});
