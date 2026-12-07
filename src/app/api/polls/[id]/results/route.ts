import { NextResponse } from "next/server";
import { assertUuid, forbidden, route } from "@/lib/http";
import { loadViewablePoll } from "@/lib/polls";
import { computeResults } from "@/lib/results";
import { getSessionUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";

/** GET /api/polls/:id/results: zbirni rezultati, ako ih korisnik po pravilima ankete sme da vidi. */
export const GET = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await getSessionUser(req);
  const { access, poll } = await loadViewablePoll(id, user);
  if (!access.canSeeResults) {
    const msg =
      poll.resultsVisibility === "AFTER_VOTE"
        ? "Rezultati su vidljivi nakon što glasate."
        : "Rezultati će biti objavljeni kada se glasanje završi.";
    throw forbidden(msg);
  }
  return NextResponse.json(await computeResults(id));
});
