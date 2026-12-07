"use client";

import { useEffect, useState } from "react";
import { RiSearchLine, RiSurveyLine } from "@remixicon/react";
import { api, qs } from "@/lib/api-client";
import type { Paginated, PollSummaryDto } from "@/shared/types";
import { PollCard, PollCardSkeleton } from "@/components/polls/PollBits";
import { EmptyState, ErrorBox, PageHeader, Pagination, Tabs } from "@/components/ui";
import { useDebounce } from "@/hooks/useDebounce";

type StatusTab = "" | "ACTIVE" | "SCHEDULED" | "CLOSED";

/** Javna lista anketa: pretraga, filteri po statusu i tipu, sortiranje i straničenje (sve na serveru). */
export default function ExplorePollsPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusTab>("ACTIVE");
  const [type, setType] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{ key: string; data: Paginated<PollSummaryDto> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const debouncedQ = useDebounce(q, 350); // čeka da korisnik prestane da kuca

  // vraćanje na prvu stranu pri promeni filtera (podešavanje state-a tokom rendera, bez efekta)
  const filterKey = [debouncedQ, status, type, sort].join("|");
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  const requestKey = qs({ q: debouncedQ, status, type, sort, page, pageSize: 9 });
  useEffect(() => {
    let cancelled = false;
    api
      .get<Paginated<PollSummaryDto>>(`/api/polls${requestKey}`)
      .then((d) => !cancelled && setResult({ key: requestKey, data: d }))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true; // ignorišemo zakasneli odgovor ako se filter u međuvremenu promenio
    };
  }, [requestKey]);
  // dok ne stigne odgovor za trenutne filtere, prikazujemo skeleton
  const data = result?.key === requestKey ? result.data : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader title="Javne ankete" description="Pronađite ankete i glasanja otvorena za sve registrovane korisnike." />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs<StatusTab>
          value={status}
          onChange={setStatus}
          tabs={[
            { value: "ACTIVE", label: "U toku" },
            { value: "SCHEDULED", label: "Zakazane" },
            { value: "CLOSED", label: "Završene" },
            { value: "", label: "Sve" },
          ]}
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <RiSearchLine className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Pretraga..."
              aria-label="Pretraga anketa"
              className="h-10 w-full rounded-xl border-0 bg-white pl-9 pr-3 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-brand-500 focus:outline-none sm:w-64"
            />
          </div>
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Tip" className="h-10 rounded-xl border-0 bg-white px-3 text-sm ring-1 ring-slate-300">
            <option value="">Svi tipovi</option>
            <option value="SURVEY">Ankete</option>
            <option value="ELECTION">Glasanja</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sortiranje" className="h-10 rounded-xl border-0 bg-white px-3 text-sm ring-1 ring-slate-300">
            <option value="newest">Najnovije</option>
            <option value="ending">Uskoro se završavaju</option>
            <option value="popular">Najviše glasova</option>
          </select>
        </div>
      </div>

      {error && <ErrorBox message={error} />}

      {!data ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <PollCardSkeleton key={i} />)}
        </div>
      ) : data.items.length === 0 ? (
        <EmptyState icon={<RiSurveyLine className="size-10" />} title="Nema anketa" description="Nijedna anketa ne odgovara izabranim filterima." />
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">Pronađeno: {data.total}</p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((p) => <PollCard key={p.id} poll={p} />)}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
