import { assertUuid, route } from "@/lib/http";
import { hasParticipated, loadViewablePoll } from "@/lib/polls";
import { subscribeToPoll, type PollEvent } from "@/lib/realtime";
import { computeResults } from "@/lib/results";
import { getSessionUser } from "@/lib/session";
import type { IdParams } from "@/lib/users";

export const GET = route<IdParams>(async (req, { params }) => {
  const { id } = await params;
  assertUuid(id, "Anketa");
  const user = await getSessionUser(req);
  const { poll, access } = await loadViewablePoll(id, user);

  let hasVoted = access.hasVoted;

  const allowed = async (status: string) => {
    if (access.canManage) return true;
    if (poll.resultsVisibility === "LIVE") return true;
    if (status === "CLOSED") return true;
    if (poll.resultsVisibility === "AFTER_VOTE") {
      if (!hasVoted && user) hasVoted = await hasParticipated(poll.id, user.id);
      return hasVoted;
    }
    return false;
  };

  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };

      send("status", { status: access.status });
      if (access.canSeeResults) send("results", await computeResults(poll.id));

      const unsubscribe = subscribeToPoll(poll.id, async (e: PollEvent) => {
        if (e.type === "status") send("status", { status: e.status });
        else if (await allowed(e.status)) send("results", e.results);
      });

      const heartbeat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          closed = true;
        }
      }, 20_000);

      let cleanedUp = false;
      cleanup = () => {
        if (cleanedUp) return;
        cleanedUp = true;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {}
      };

      if (req.signal.aborted) cleanup();
      else req.signal.addEventListener("abort", cleanup);
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
});
