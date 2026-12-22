"use client";

import { useEffect, useRef, useState } from "react";
import type { PollResultsDto, PollStatus } from "@/shared/types";

export function usePollStream(
  pollId: string,
  enabled = true,
  version = 0,
  onStatus?: (status: PollStatus) => void,
) {
  const [results, setResults] = useState<PollResultsDto | null>(null);
  const [connected, setConnected] = useState(false);

  const onStatusRef = useRef(onStatus);
  useEffect(() => {
    onStatusRef.current = onStatus;
  });

  useEffect(() => {
    if (!enabled) return;
    const es = new EventSource(`/api/polls/${pollId}/stream`);

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.addEventListener("results", (e) => setResults(JSON.parse((e as MessageEvent).data)));
    es.addEventListener("status", (e) => onStatusRef.current?.(JSON.parse((e as MessageEvent).data).status));

    return () => {
      es.close();
      setConnected(false);
    };
  }, [pollId, enabled, version]);

  return { results, connected };
}
