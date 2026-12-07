"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RiAddLine, RiDraftLine, RiFileList3Line, RiLiveLine, RiSearchLine, RiTeamLine } from "@remixicon/react";
import { api, qs } from "@/lib/api-client";
import type { PollStatus, PollSummaryDto } from "@/shared/types";
import { RequireRole } from "@/components/RequireRole";
import { StatusBadge, PollTimeInfo } from "@/components/polls/PollBits";
import { Badge, Card, EmptyState, LinkButton, PageHeader, StatCard, Tabs } from "@/components/ui";
import { useDebounce } from "@/hooks/useDebounce";
import { TYPE_LABEL, pluralGlas } from "@/lib/format";

type Filter = "" | PollStatus;

/** Kontrolna tabla organizatora: sve njegove ankete sa statusima i brzim pristupom. */
function OrganizerContent() {
  const [result, setResult] = useState<{ key: string; items: PollSummaryDto[] } | null>(null);
  const [all, setAll] = useState<PollSummaryDto[]>([]);
  const [status, setStatus] = useState<Filter>("");
  const [q, setQ] = useState("");
  const debouncedQ = useDebounce(q, 300);

  useEffect(() => {
    api.get<{ items: PollSummaryDto[] }>("/api/polls/mine").then((d) => setAll(d.items)).catch(() => {});
  }, []);

  const requestKey = qs({ status, q: debouncedQ });
  useEffect(() => {
    api
      .get<{ items: PollSummaryDto[] }>(`/api/polls/mine${requestKey}`)
      .then((d) => setResult({ key: requestKey, items: d.items }))
      .catch(() => setResult({ key: requestKey, items: [] }));
  }, [requestKey]);
  // null = učitavanje (odgovor za trenutni filter još nije stigao)
  const items = result?.key === requestKey ? result.items : null;

  const count = (s: PollStatus) => all.filter((p) => p.status === s).length;
  const totalVotes = all.reduce((s, p) => s + p.voteCount, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        title="Moje ankete"
        description="Kreirajte, objavljujte i pratite svoje ankete i glasanja."
        actions={
          <>
            <LinkButton href="/organizator/grupe" variant="outline"><RiTeamLine className="size-4" /> Grupe</LinkButton>
            <LinkButton href="/organizator/ankete/nova"><RiAddLine className="size-4" /> Nova anketa</LinkButton>
          </>
        }
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Ukupno anketa" value={all.length} icon={<RiFileList3Line className="size-5" />} />
        <StatCard label="U toku" value={count("ACTIVE")} icon={<RiLiveLine className="size-5" />} />
        <StatCard label="Nacrti" value={count("DRAFT")} icon={<RiDraftLine className="size-5" />} />
        <StatCard label="Ukupno glasova" value={totalVotes} icon={<RiTeamLine className="size-5" />} />
      </div>

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs<Filter>
          value={status}
          onChange={setStatus}
          tabs={[
            { value: "", label: "Sve" },
            { value: "DRAFT", label: "Nacrti" },
            { value: "SCHEDULED", label: "Zakazane" },
            { value: "ACTIVE", label: "U toku" },
            { value: "CLOSED", label: "Završene" },
            { value: "ARCHIVED", label: "Arhiva" },
          ]}
        />
        <div className="relative">
          <RiSearchLine className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pretraga po naslovu..." aria-label="Pretraga" className="h-10 w-full rounded-xl border-0 bg-white pl-9 pr-3 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-brand-500 focus:outline-none md:w-64" />
        </div>
      </div>

      {items && items.length === 0 ? (
        <EmptyState
          icon={<RiFileList3Line className="size-10" />}
          title="Nema anketa"
          description="Napravite prvu anketu ili glasanje za nekoliko minuta."
          action={<LinkButton href="/organizator/ankete/nova"><RiAddLine className="size-4" /> Nova anketa</LinkButton>}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Naslov</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Vreme</th>
                  <th className="px-5 py-3 text-right">Glasovi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(items ?? []).map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <Link href={`/organizator/ankete/${p.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                        {p.title}
                      </Link>
                      <div className="mt-1 flex gap-1.5">
                        <Badge color={p.type === "ELECTION" ? "violet" : "brand"}>{TYPE_LABEL[p.type]}</Badge>
                        {p.accessMode === "RESTRICTED" && <Badge color="amber">Pozvani</Badge>}
                        {p.isAnonymous && <Badge>Anonimno</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={p.status} /></td>
                    <td className="px-5 py-4 text-slate-500"><PollTimeInfo poll={p} /></td>
                    <td className="px-5 py-4 text-right font-medium text-slate-700">{pluralGlas(p.voteCount)}</td>
                  </tr>
                ))}
                {!items &&
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={4} className="px-5 py-4"><div className="h-5 animate-pulse rounded bg-slate-100" /></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

export default function OrganizerPage() {
  return (
    <RequireRole roles={["ORGANIZER", "ADMIN"]}>
      <OrganizerContent />
    </RequireRole>
  );
}
