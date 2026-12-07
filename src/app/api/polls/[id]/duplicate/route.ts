import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { pollInvites, polls } from "@/db/schema";
import { audit } from "@/lib/audit";
import { assertUuid, route } from "@/lib/http";
import { insertQuestions, loadManagedPoll } from "@/lib/polls";
import { requireUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";

/**
 * POST /api/polls/:id/duplicate: pravi kopiju ankete kao novi nacrt
 * (ista pitanja, opcije, pravila i pozivi; počinje za 1 sat i traje isto kao original).
 */
export const POST = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const original = await loadManagedPoll(id, user);

  const full = await db.query.polls.findFirst({
    where: eq(polls.id, original.id),
    with: {
      questions: { orderBy: (q, { asc }) => [asc(q.position)], with: { options: { orderBy: (o, { asc }) => [asc(o.position)] } } },
      invites: true,
    },
  });
  if (!full) throw new Error("Anketa ne postoji");

  const duration = full.endsAt.getTime() - full.startsAt.getTime();
  const startsAt = new Date(Date.now() + 60 * 60 * 1000);
  const endsAt = new Date(startsAt.getTime() + duration);

  const copy = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(polls)
      .values({
        title: `${full.title} (kopija)`.slice(0, 200),
        description: full.description,
        type: full.type,
        accessMode: full.accessMode,
        isAnonymous: full.isAnonymous,
        resultsVisibility: full.resultsVisibility,
        startsAt,
        endsAt,
        status: "DRAFT",
        ownerId: user.id,
      })
      .returning();

    await insertQuestions(
      tx,
      created.id,
      full.questions.map((q) => ({
        type: q.type,
        text: q.text,
        description: q.description,
        isRequired: q.isRequired,
        minChoices: q.minChoices,
        maxChoices: q.maxChoices,
        scaleMin: q.scaleMin,
        scaleMax: q.scaleMax,
        scaleMinLabel: q.scaleMinLabel,
        scaleMaxLabel: q.scaleMaxLabel,
        maxLength: q.maxLength,
        options: q.options.map((o) => ({ text: o.text })),
      })),
    );

    if (full.invites.length) {
      await tx.insert(pollInvites).values(
        full.invites.map((i) => ({ pollId: created.id, userId: i.userId, groupId: i.groupId })),
      );
    }

    await audit(
      { actorId: user.id, action: "POLL_DUPLICATED", entityType: "poll", entityId: created.id, metadata: { from: full.id } },
      tx,
    );
    return created;
  });

  return NextResponse.json({ id: copy.id }, { status: 201 });
});
