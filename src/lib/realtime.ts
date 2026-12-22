import { EventEmitter } from "node:events";
import type { PollResultsDto, PollStatus } from "@/shared/types";

export type PollEvent =
  | { type: "results"; pollId: string; status: PollStatus; results: PollResultsDto }
  | { type: "status"; pollId: string; status: PollStatus };

const globalForBus = globalThis as unknown as { pollBus?: EventEmitter };
const bus = (globalForBus.pollBus ??= (() => {
  const e = new EventEmitter();
  e.setMaxListeners(0);
  return e;
})());

const channel = (pollId: string) => `poll:${pollId}`;

export function publishPollEvent(event: PollEvent) {
  bus.emit(channel(event.pollId), event);
}

export function subscribeToPoll(pollId: string, listener: (e: PollEvent) => void) {
  bus.on(channel(pollId), listener);
  return () => {
    bus.off(channel(pollId), listener);
  };
}

export function listenerCount(pollId: string) {
  return bus.listenerCount(channel(pollId));
}
