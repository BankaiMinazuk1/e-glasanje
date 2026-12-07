import { and, eq, or, sql, type SQL } from "drizzle-orm";
import { db, type Tx } from "@/db";
import {
  groupMembers,
  options,
  participations,
  pollInvites,
  polls,
  questions,
  type Poll,
} from "@/db/schema";
import type {
  PollDetailDto,
  PollPermissionsDto,
  PollStatus,
  PollSummaryDto,
  QuestionDto,
} from "@/shared/types";
import type { PollInput } from "./validation";
import type { SessionUser } from "./session";
import { notFound } from "./http";

/* =========================================================================
 * STATUS ANKETE
 * ========================================================================= */

/**
 * Stvarni status ankete u ovom trenutku.
 * Status u bazi ažurira planer (svakih 15 s), ali da ne bismo zavisili od njega,
 * status uvek računamo i iz vremena početka i kraja. Server je jedini izvor istine o roku.
 */
export function effectiveStatus(
  p: Pick<Poll, "status" | "startsAt" | "endsAt" | "closedAt">,
  now = new Date(),
): PollStatus {
  if (p.status === "DRAFT" || p.status === "ARCHIVED") return p.status;
  if (p.status === "CLOSED" || p.closedAt) return "CLOSED";
  if (now >= p.endsAt) return "CLOSED";
  if (now < p.startsAt) return "SCHEDULED";
  return "ACTIVE";
}

/** SQL uslovi za filtriranje po stvarnom statusu (isto pravilo kao effectiveStatus, ali u bazi). */
export function statusFilter(status: "SCHEDULED" | "ACTIVE" | "CLOSED"): SQL {
  switch (status) {
    case "ACTIVE":
      return sql`(${polls.status} IN ('SCHEDULED','ACTIVE') AND ${polls.closedAt} IS NULL AND ${polls.startsAt} <= now() AND ${polls.endsAt} > now())`;
    case "SCHEDULED":
      return sql`(${polls.status} IN ('SCHEDULED','ACTIVE') AND ${polls.closedAt} IS NULL AND ${polls.startsAt} > now())`;
    case "CLOSED":
      return sql`(${polls.status} = 'CLOSED' OR (${polls.status} IN ('SCHEDULED','ACTIVE') AND ${polls.endsAt} <= now()))`;
  }
}

/** Objavljene ankete (sve osim nacrta i arhiviranih). */
export const publishedFilter = sql`${polls.status} IN ('SCHEDULED','ACTIVE','CLOSED')`;

/* =========================================================================
 * PRAVA PRISTUPA
 * ========================================================================= */

/** Da li je korisnik pozvan u anketu, direktno ili preko neke od svojih grupa. */
export async function isInvited(pollId: string, userId: string, runner: typeof db | Tx = db) {
  const rows = await runner
    .select({ one: sql<number>`1` })
    .from(pollInvites)
    .leftJoin(groupMembers, eq(groupMembers.groupId, pollInvites.groupId))
    .where(
      and(
        eq(pollInvites.pollId, pollId),
        or(eq(pollInvites.userId, userId), eq(groupMembers.userId, userId)),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

export async function hasParticipated(pollId: string, userId: string, runner: typeof db | Tx = db) {
  const rows = await runner
    .select({ id: participations.id })
    .from(participations)
    .where(and(eq(participations.pollId, pollId), eq(participations.userId, userId)))
    .limit(1);
  return rows.length > 0;
}

export type PollAccess = PollPermissionsDto & { canView: boolean; status: PollStatus };

/**
 * Centralno mesto za sva pravila pristupa anketi. Koriste ga API rute,
 * glasanje i stream rezultata, pa su pravila svuda ista.
 */
export async function getPollAccess(poll: Poll, user: SessionUser | null): Promise<PollAccess> {
  const status = effectiveStatus(poll);
  const canManage = !!user && (user.role === "ADMIN" || user.id === poll.ownerId);
  const invited = user && poll.accessMode === "RESTRICTED" ? await isInvited(poll.id, user.id) : false;
  const hasVoted = user ? await hasParticipated(poll.id, user.id) : false;

  const isPublished = status !== "DRAFT" && status !== "ARCHIVED";
  const hasAccess = poll.accessMode === "PUBLIC" || invited;
  const canView = canManage || (isPublished && hasAccess);

  let voteBlockedReason: string | null = null;
  if (!user) voteBlockedReason = "Prijavite se da biste glasali.";
  else if (hasVoted) voteBlockedReason = "Već ste glasali u ovoj anketi.";
  else if (!isPublished) voteBlockedReason = "Anketa nije objavljena.";
  else if (!hasAccess) voteBlockedReason = "Niste na listi korisnika koji smeju da glasaju.";
  else if (status === "SCHEDULED") voteBlockedReason = "Glasanje još nije počelo.";
  else if (status === "CLOSED") voteBlockedReason = "Glasanje je završeno.";

  let canSeeResults = false;
  if (canManage) canSeeResults = true;
  else if (canView && isPublished) {
    if (poll.resultsVisibility === "LIVE") canSeeResults = true;
    else if (poll.resultsVisibility === "AFTER_VOTE") canSeeResults = hasVoted || status === "CLOSED";
    else canSeeResults = status === "CLOSED";
  }

  return {
    status,
    canView,
    canManage,
    hasVoted,
    canVote: voteBlockedReason === null,
    canSeeResults,
    voteBlockedReason,
  };
}

/** Učitava anketu i proverava da li korisnik sme da je vidi; inače 404 (ne otkrivamo da postoji). */
export async function loadViewablePoll(pollId: string, user: SessionUser | null) {
  const poll = await db.query.polls.findFirst({ where: eq(polls.id, pollId) });
  if (!poll) throw notFound("Anketa ne postoji.");
  const access = await getPollAccess(poll, user);
  if (!access.canView) throw notFound("Anketa ne postoji.");
  return { poll, access };
}

/** Učitava anketu kojom korisnik upravlja (vlasnik ili admin). */
export async function loadManagedPoll(pollId: string, user: SessionUser) {
  const poll = await db.query.polls.findFirst({ where: eq(polls.id, pollId) });
  if (!poll) throw notFound("Anketa ne postoji.");
  if (poll.ownerId !== user.id && user.role !== "ADMIN") throw notFound("Anketa ne postoji.");
  return poll;
}

/* =========================================================================
 * SERIJALIZACIJA (red iz baze → DTO)
 * ========================================================================= */

/** Kolone za liste anketa, uključujući broj pitanja i glasova (podupiti). */
export const pollListColumns = {
  id: polls.id,
  title: polls.title,
  description: polls.description,
  type: polls.type,
  status: polls.status,
  accessMode: polls.accessMode,
  isAnonymous: polls.isAnonymous,
  resultsVisibility: polls.resultsVisibility,
  startsAt: polls.startsAt,
  endsAt: polls.endsAt,
  closedAt: polls.closedAt,
  createdAt: polls.createdAt,
  ownerId: polls.ownerId,
  questionCount: sql<number>`(SELECT count(*)::int FROM questions q WHERE q.poll_id = "polls"."id")`,
  voteCount: sql<number>`(SELECT count(*)::int FROM participations pa WHERE pa.poll_id = "polls"."id")`,
};

type PollListRow = {
  id: string;
  title: string;
  description: string | null;
  type: Poll["type"];
  status: Poll["status"];
  accessMode: Poll["accessMode"];
  isAnonymous: boolean;
  resultsVisibility: Poll["resultsVisibility"];
  startsAt: Date;
  endsAt: Date;
  closedAt: Date | null;
  createdAt: Date;
  questionCount: number;
  voteCount: number;
  ownerFirstName: string;
  ownerLastName: string;
  ownerId: string;
  hasVoted?: boolean;
};

export function toPollSummary(row: PollListRow): PollSummaryDto {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    type: row.type,
    status: effectiveStatus(row),
    accessMode: row.accessMode,
    isAnonymous: row.isAnonymous,
    resultsVisibility: row.resultsVisibility,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    owner: { id: row.ownerId, firstName: row.ownerFirstName, lastName: row.ownerLastName },
    questionCount: Number(row.questionCount),
    voteCount: Number(row.voteCount),
    ...(row.hasVoted !== undefined ? { hasVoted: row.hasVoted } : {}),
  };
}

/** Puni prikaz ankete sa pitanjima i pravima trenutnog korisnika. */
export async function getPollDetail(poll: Poll, access: PollAccess): Promise<PollDetailDto> {
  const full = await db.query.polls.findFirst({
    where: eq(polls.id, poll.id),
    with: {
      owner: { columns: { id: true, firstName: true, lastName: true } },
      questions: {
        orderBy: (q, { asc }) => [asc(q.position)],
        with: { options: { orderBy: (o, { asc }) => [asc(o.position)] } },
      },
    },
  });
  if (!full) throw notFound("Anketa ne postoji.");

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(participations)
    .where(eq(participations.pollId, poll.id));

  const questionsDto: QuestionDto[] = full.questions.map((q) => ({
    id: q.id,
    type: q.type,
    text: q.text,
    description: q.description,
    isRequired: q.isRequired,
    position: q.position,
    minChoices: q.minChoices,
    maxChoices: q.maxChoices,
    scaleMin: q.scaleMin,
    scaleMax: q.scaleMax,
    scaleMinLabel: q.scaleMinLabel,
    scaleMaxLabel: q.scaleMaxLabel,
    maxLength: q.maxLength,
    options: q.options.map((o) => ({ id: o.id, text: o.text, position: o.position })),
  }));

  return {
    id: full.id,
    title: full.title,
    description: full.description,
    type: full.type,
    status: access.status,
    accessMode: full.accessMode,
    isAnonymous: full.isAnonymous,
    resultsVisibility: full.resultsVisibility,
    startsAt: full.startsAt.toISOString(),
    endsAt: full.endsAt.toISOString(),
    createdAt: full.createdAt.toISOString(),
    closedAt: full.closedAt?.toISOString() ?? null,
    publishedAt: full.publishedAt?.toISOString() ?? null,
    owner: full.owner,
    questionCount: full.questions.length,
    voteCount: count,
    hasVoted: access.hasVoted,
    questions: questionsDto,
    permissions: {
      canVote: access.canVote,
      canSeeResults: access.canSeeResults,
      canManage: access.canManage,
      hasVoted: access.hasVoted,
      voteBlockedReason: access.voteBlockedReason,
    },
  };
}

/* =========================================================================
 * KREIRANJE I IZMENA
 * ========================================================================= */

/** Upisuje pitanja i opcije ankete (koristi se pri kreiranju, izmeni i kloniranju). */
export async function insertQuestions(tx: Tx, pollId: string, input: PollInput["questions"]) {
  for (const [index, q] of input.entries()) {
    const isChoice = q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE" || q.type === "RANKING";
    const [question] = await tx
      .insert(questions)
      .values({
        pollId,
        type: q.type,
        text: q.text,
        description: q.description || null,
        isRequired: q.isRequired,
        position: index + 1,
        minChoices: q.type === "MULTIPLE_CHOICE" ? (q.minChoices ?? (q.isRequired ? 1 : 0)) : null,
        maxChoices: q.type === "MULTIPLE_CHOICE" ? (q.maxChoices ?? q.options.length) : null,
        scaleMin: q.type === "RATING" ? (q.scaleMin ?? 1) : null,
        scaleMax: q.type === "RATING" ? (q.scaleMax ?? 5) : null,
        scaleMinLabel: q.type === "RATING" ? q.scaleMinLabel || null : null,
        scaleMaxLabel: q.type === "RATING" ? q.scaleMaxLabel || null : null,
        maxLength: q.type === "TEXT" ? (q.maxLength ?? 1000) : null,
      })
      .returning({ id: questions.id });

    if (isChoice && q.options.length) {
      await tx.insert(options).values(
        q.options.map((o, i) => ({ questionId: question.id, text: o.text, position: i + 1 })),
      );
    }
  }
}

export function pollValues(input: PollInput) {
  return {
    title: input.title,
    description: input.description || null,
    type: input.type,
    accessMode: input.accessMode,
    isAnonymous: input.isAnonymous,
    resultsVisibility: input.resultsVisibility,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
  };
}
