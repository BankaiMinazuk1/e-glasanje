import { EventEmitter } from "node:events";
import type { PollResultsDto, PollStatus } from "@/shared/types";

/**
 * "Magistrala događaja" (event bus) za rezultate u realnom vremenu.
 *
 * Kada neko glasa ili se anketi promeni status, servis objavi događaj ovde,
 * a svaka otvorena SSE veza (/api/polls/[id]/stream) koja prati tu anketu
 * dobija događaj i prosleđuje ga pregledaču.
 *
 * EventEmitter čuvamo na globalThis da bi ga delile sve API rute i planer
 * u istom Node.js procesu (i posle ponovnog učitavanja modula u razvoju).
 */
export type PollEvent =
  | { type: "results"; pollId: string; status: PollStatus; results: PollResultsDto }
  | { type: "status"; pollId: string; status: PollStatus };

const globalForBus = globalThis as unknown as { pollBus?: EventEmitter };
const bus = (globalForBus.pollBus ??= (() => {
  const e = new EventEmitter();
  e.setMaxListeners(0); // neograničen broj posmatrača
  return e;
})());

const channel = (pollId: string) => `poll:${pollId}`;

export function publishPollEvent(event: PollEvent) {
  bus.emit(channel(event.pollId), event);
}

/** Pretplata na događaje jedne ankete; vraća funkciju za odjavu. */
export function subscribeToPoll(pollId: string, listener: (e: PollEvent) => void) {
  bus.on(channel(pollId), listener);
  return () => {
    bus.off(channel(pollId), listener);
  };
}

export function listenerCount(pollId: string) {
  return bus.listenerCount(channel(pollId));
}
