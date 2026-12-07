import { assertUuid, route } from "@/lib/http";
import { loadManagedPoll } from "@/lib/polls";
import { computeResults, resultsToCsv } from "@/lib/results";
import { requireUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";

/** GET /api/polls/:id/results/export: preuzimanje rezultata kao CSV (vlasnik i admin). */
export const GET = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await requireUser(req, ["ORGANIZER", "ADMIN"]);
  const poll = await loadManagedPoll(id, user);
  const csv = resultsToCsv(poll.title, await computeResults(id));
  const fileName = `rezultati-${poll.title.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 50)}.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    },
  });
});
