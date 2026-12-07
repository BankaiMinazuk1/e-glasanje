"use client";

import { useEffect, useRef, useState } from "react";
import type { PollResultsDto, PollStatus } from "@/shared/types";

/**
 * Hook za rezultate u realnom vremenu.
 * Otvara SSE vezu ka /api/polls/:id/stream preko ugrađenog EventSource API-ja.
 * Kad server pošalje događaj "results", state se ažurira i React ponovo iscrta
 * grafikone, bez ponovnog učitavanja stranice.
 *
 * - `version`: kad se promeni (npr. posle glasanja), veza se otvara iznova, pa
 *   server ponovo proveri prava (pravilo "rezultati posle glasanja").
 * - `onStatus`: poziva se kad server javi promenu statusa (otvaranje ili zatvaranje ankete).
 */
export function usePollStream(
  pollId: string,
  enabled = true,
  version = 0,
  onStatus?: (status: PollStatus) => void,
) {
  const [results, setResults] = useState<PollResultsDto | null>(null);
  const [connected, setConnected] = useState(false);

  // poslednju verziju callback-a čuvamo u ref-u da promena funkcije ne bi ponovo otvarala vezu
  const onStatusRef = useRef(onStatus);
  useEffect(() => {
    onStatusRef.current = onStatus;
  });

  useEffect(() => {
    if (!enabled) return;
    const es = new EventSource(`/api/polls/${pollId}/stream`);

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false); // EventSource se sam ponovo povezuje
    es.addEventListener("results", (e) => setResults(JSON.parse((e as MessageEvent).data)));
    es.addEventListener("status", (e) => onStatusRef.current?.(JSON.parse((e as MessageEvent).data).status));

    return () => {
      es.close(); // zatvaranje veze kad korisnik napusti stranicu
      setConnected(false);
    };
  }, [pollId, enabled, version]);

  return { results, connected };
}
