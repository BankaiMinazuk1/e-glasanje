"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RiSearchLine } from "@remixicon/react";
import { api, qs } from "@/lib/api-client";
import type { Paginated, PollSummaryDto } from "@/shared/types";
import { useToast } from "@/components/providers/ToastProvider";
import { StatusBadge } from "@/components/polls/PollBits";
import { Button, Card, ConfirmDialog, PageHeader, Pagination } from "@/components/ui";
import { useDebounce } from "@/hooks/useDebounce";
import { TYPE_LABEL, formatDate, pluralGlas } from "@/lib/format";

/** Moderacija: sve ankete u sistemu, prinudno zatvaranje i brisanje. */
export default function AdminPollsPage() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<PollSummaryDto> | null>(null);
  const [action, setAction] = useState<{ type: "close" | "delete"; poll: PollSummaryDto } | null>(null);
  const debouncedQ = useDebounce(q, 300);

  const load = useCallback(() => {
    api.get<Paginated<PollSummaryDto>>(`/api/admin/polls${qs({ q: debouncedQ, status, page, pageSize: 15 })}`).then(setData);
  }, [debouncedQ, status, page]);
  // vraćanje na prvu stranu pri promeni filtera (podešavanje state-a tokom rendera, bez efekta)
  const filterKey = [debouncedQ, status].join("|");
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }
  useEffect(load, [load]);

  async function run() {
    if (!action) return;
    try {
      if (action.type === "close") {
        await api.post(`/api/polls/${action.poll.id}/close`);
        toast("Anketa je zatvorena.");
      } else {
        await api.delete(`/api/polls/${action.poll.id}?hard=true`);
        toast("Anketa je trajno obrisana.");
      }
      setAction(null);
      load();
    } catch (e) {
      toast((e as Error).message, "error");
      setAction(null);
    }
  }

  return (
    <div>
      <PageHeader title="Ankete" description="Sve ankete u sistemu, nezavisno od organizatora." />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <RiSearchLine className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pretraga po naslovu..." aria-label="Pretraga anketa" className="h-10 w-full rounded-xl border-0 bg-white pl-9 pr-3 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-brand-500 focus:outline-none" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="h-10 rounded-xl border-0 bg-white px-3 text-sm ring-1 ring-slate-300">
          <option value="">Svi statusi</option>
          <option value="DRAFT">Nacrti</option>
          <option value="SCHEDULED">Zakazane</option>
          <option value="ACTIVE">U toku</option>
          <option value="CLOSED">Završene</option>
          <option value="ARCHIVED">Arhivirane</option>
        </select>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Anketa</th>
                <th className="px-5 py-3">Organizator</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Glasovi</th>
                <th className="px-5 py-3 text-right">Akcije</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.items.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <Link href={`/organizator/ankete/${p.id}`} className="font-medium text-slate-800 hover:text-brand-700">{p.title}</Link>
                    <p className="text-xs text-slate-500">{TYPE_LABEL[p.type]} · napravljena {formatDate(p.createdAt)}</p>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{p.owner.firstName} {p.owner.lastName}</td>
                  <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-5 py-3 text-slate-600">{pluralGlas(p.voteCount)}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      {(p.status === "ACTIVE" || p.status === "SCHEDULED") && (
                        <Button size="sm" variant="outline" onClick={() => setAction({ type: "close", poll: p })}>Zatvori</Button>
                      )}
                      <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setAction({ type: "delete", poll: p })}>Obriši</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && data.items.length === 0 && <p className="p-5 text-sm text-slate-500">Nema anketa.</p>}
      </Card>
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}

      <ConfirmDialog
        open={!!action}
        title={action?.type === "close" ? "Prinudno zatvaranje" : "Trajno brisanje"}
        message={
          action?.type === "close"
            ? `Glasanje "${action.poll.title}" biće odmah zatvoreno.`
            : `Anketa "${action?.poll.title}" biće trajno obrisana zajedno sa svim glasovima. Ova radnja se ne može poništiti.`
        }
        confirmLabel={action?.type === "close" ? "Zatvori" : "Obriši trajno"}
        danger
        onConfirm={run}
        onClose={() => setAction(null)}
      />
    </div>
  );
}
