import { and, eq, inArray, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { polls } from "@/db/schema";
import { audit } from "./audit";
import { computeResults } from "./results";
import { publishPollEvent } from "./realtime";

/**
 * Planer: svakih 15 sekundi usklađuje status anketa u bazi sa vremenom.
 *  - SCHEDULED → ACTIVE kada nastupi vreme početka
 *  - SCHEDULED/ACTIVE → CLOSED kada istekne vreme završetka
 * i svima koji prate anketu šalje događaj o promeni statusa.
 *
 * Napomena: glasanje i prikaz NE zavise od planera, jer se status uvek računa i
 * iz vremena (effectiveStatus). Planer služi da baza bude ažurna i da
 * pregledači dobiju obaveštenje u trenutku otvaranja ili zatvaranja.
 */
const INTERVAL_MS = 15_000;

export async function runSchedulerTick() {
  const now = new Date();

  // 1) otvaranje zakazanih anketa
  const opened = await db
    .update(polls)
    .set({ status: "ACTIVE", updatedAt: now })
    .where(and(eq(polls.status, "SCHEDULED"), lte(polls.startsAt, now), isNull(polls.closedAt)))
    .returning({ id: polls.id, endsAt: polls.endsAt });

  for (const p of opened) {
    if (p.endsAt > now) {
      publishPollEvent({ type: "status", pollId: p.id, status: "ACTIVE" });
      await audit({ action: "POLL_AUTO_OPENED", entityType: "poll", entityId: p.id });
    }
  }

  // 2) zatvaranje isteklih anketa
  const closed = await db
    .update(polls)
    .set({ status: "CLOSED", updatedAt: now })
    .where(and(inArray(polls.status, ["SCHEDULED", "ACTIVE"]), lte(polls.endsAt, now)))
    .returning({ id: polls.id, endsAt: polls.endsAt });

  for (const p of closed) {
    // closed_at = stvarno vreme isteka, ne vreme kada je planer primetio
    await db.update(polls).set({ closedAt: p.endsAt }).where(eq(polls.id, p.id));
    publishPollEvent({ type: "status", pollId: p.id, status: "CLOSED" });
    const results = await computeResults(p.id);
    publishPollEvent({ type: "results", pollId: p.id, status: "CLOSED", results });
    await audit({ action: "POLL_AUTO_CLOSED", entityType: "poll", entityId: p.id });
  }

  return { opened: opened.length, closed: closed.length };
}

const globalForScheduler = globalThis as unknown as { pollScheduler?: NodeJS.Timeout };

/** Pokreće planer jednom po procesu (poziva se iz src/instrumentation.ts). */
export function startScheduler() {
  if (globalForScheduler.pollScheduler) return;
  const tick = () =>
    runSchedulerTick().catch((err) => console.error("[planer] greška:", err));
  void tick();
  globalForScheduler.pollScheduler = setInterval(tick, INTERVAL_MS);
  console.log(`[planer] pokrenut (interval ${INTERVAL_MS / 1000} s)`);
}
