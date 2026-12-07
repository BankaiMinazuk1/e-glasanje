import { asc, desc, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { answers, ballots, options, participations, questions, users } from "@/db/schema";
import { assertUuid, route } from "@/lib/http";
import { loadManagedPoll } from "@/lib/polls";
import { requireUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";

/**
 * GET /api/polls/:id/participants: ko je glasao (vlasnik i admin).
 *  - anonimna anketa: SAMO lista učesnika (ime, vreme), bez ikakve veze sa odgovorima
 *  - poimenična anketa: i odgovori svakog glasača
 */
export const GET = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const poll = await loadManagedPoll(id, user);

  const participants = await db
    .select({
      userId: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      votedAt: participations.votedAt,
    })
    .from(participations)
    .innerJoin(users, eq(users.id, participations.userId))
    .where(eq(participations.pollId, id))
    .orderBy(desc(participations.votedAt));

  const items = participants.map((p) => ({ ...p, votedAt: p.votedAt.toISOString() }));

  if (poll.isAnonymous) {
    return NextResponse.json({ anonymous: true, items, ballots: null });
  }

  // poimenična anketa: listići imaju voter_id, pa možemo prikazati ko je šta odgovorio
  const pollBallots = await db
    .select({ id: ballots.id, voterId: ballots.voterId })
    .from(ballots)
    .where(eq(ballots.pollId, id));
  const ballotIds = pollBallots.map((b) => b.id);

  const rows = ballotIds.length
    ? await db
        .select({
          ballotId: answers.ballotId,
          questionId: answers.questionId,
          questionText: questions.text,
          position: questions.position,
          optionText: options.text,
          rank: answers.rank,
          numericValue: answers.numericValue,
          textValue: answers.textValue,
        })
        .from(answers)
        .innerJoin(questions, eq(questions.id, answers.questionId))
        .leftJoin(options, eq(options.id, answers.optionId))
        .where(inArray(answers.ballotId, ballotIds))
        .orderBy(asc(questions.position), asc(answers.rank))
    : [];

  const ballotsDto = pollBallots.map((b) => {
    const mine = rows.filter((r) => r.ballotId === b.id);
    const byQuestion = new Map<string, { question: string; position: number; answer: string[] }>();
    for (const r of mine) {
      const entry = byQuestion.get(r.questionId) ?? { question: r.questionText, position: r.position, answer: [] };
      if (r.optionText) entry.answer.push(r.rank ? `${r.rank}. ${r.optionText}` : r.optionText);
      else if (r.numericValue !== null) entry.answer.push(String(r.numericValue));
      else if (r.textValue) entry.answer.push(r.textValue);
      byQuestion.set(r.questionId, entry);
    }
    return {
      voterId: b.voterId,
      answers: [...byQuestion.values()].sort((a, c) => a.position - c.position),
    };
  });

  return NextResponse.json({ anonymous: false, items, ballots: ballotsDto });
});
