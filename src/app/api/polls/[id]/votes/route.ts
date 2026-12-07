import { NextResponse } from "next/server";
import { assertUuid, parseBody, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";
import { voteInputSchema } from "@/lib/validation";
import { castVote } from "@/lib/votes";

/** POST /api/polls/:id/votes: predaja glasa (svi odgovori odjednom). Cela logika je u lib/votes.ts. */
export const POST = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  rateLimit(req, "vote", 20, 60_000);
  const user = await requireUser(req);
  const input = await parseBody(req, voteInputSchema);
  const result = await castVote(id, user, input);
  return NextResponse.json(result, { status: 201 });
});
