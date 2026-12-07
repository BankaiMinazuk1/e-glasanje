"use client";

import { useEffect, useState } from "react";
import { api, qs } from "@/lib/api-client";
import type { AuditLogDto, Paginated } from "@/shared/types";
import { Badge, Card, PageHeader, Pagination } from "@/components/ui";
import { formatDateTime } from "@/lib/format";

const ACTION_LABEL: Record<string, string> = {
  USER_REGISTERED: "Registracija",
  USER_LOGIN: "Prijava",
  USER_LOGIN_FAILED: "Neuspešna prijava",
  USER_UPDATED: "Izmena profila",
  USER_PASSWORD_CHANGED: "Promena lozinke",
  USER_ROLE_CHANGED: "Promena uloge",
  USER_BLOCKED: "Blokiranje",
  USER_UNBLOCKED: "Odblokiranje",
  USER_DELETED: "Brisanje korisnika",
  POLL_CREATED: "Nova anketa",
  POLL_UPDATED: "Izmena ankete",
  POLL_PUBLISHED: "Objava ankete",
  POLL_CLOSED: "Zatvaranje ankete",
  POLL_AUTO_OPENED: "Automatsko otvaranje",
  POLL_AUTO_CLOSED: "Automatsko zatvaranje",
  POLL_DUPLICATED: "Kopija ankete",
  POLL_DELETED: "Brisanje ankete",
  POLL_ARCHIVED: "Arhiviranje ankete",
  INVITE_ADDED: "Dodat poziv",
  INVITE_REMOVED: "Uklonjen poziv",
  VOTE_CAST: "Glasanje",
  GROUP_CREATED: "Nova grupa",
  GROUP_UPDATED: "Izmena grupe",
  GROUP_DELETED: "Brisanje grupe",
  GROUP_MEMBER_ADDED: "Dodat član",
  GROUP_MEMBER_REMOVED: "Uklonjen član",
};

const color = (a: string) =>
  a.includes("FAILED") || a.includes("DELETED") || a === "USER_BLOCKED"
    ? "rose"
    : a === "VOTE_CAST"
      ? "green"
      : a.startsWith("POLL")
        ? "brand"
        : a.startsWith("GROUP") || a.startsWith("INVITE")
          ? "violet"
          : "slate";

/** Revizioni log: ko je, kada i šta uradio. Sadržaj glasova se nikad ne beleži. */
export default function AuditLogPage() {
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<AuditLogDto> | null>(null);

  // vraćanje na prvu stranu pri promeni filtera (podešavanje state-a tokom rendera, bez efekta)
  const filterKey = [action].join("|");
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }
  useEffect(() => {
    api.get<Paginated<AuditLogDto>>(`/api/admin/audit-logs${qs({ action, page, pageSize: 25 })}`).then(setData);
  }, [action, page]);

  return (
    <div>
      <PageHeader
        title="Revizioni log"
        description="Evidencija važnih radnji u sistemu. Za glasanje se beleži samo da je korisnik glasao, nikada za koga."
      />
      <div className="mb-4">
        <select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Radnja" className="h-10 rounded-xl border-0 bg-white px-3 text-sm ring-1 ring-slate-300">
          <option value="">Sve radnje</option>
          {Object.entries(ACTION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Vreme</th>
                <th className="px-5 py-3">Korisnik</th>
                <th className="px-5 py-3">Radnja</th>
                <th className="px-5 py-3">Detalji</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.items.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap px-5 py-3 text-slate-500">{formatDateTime(l.createdAt)}</td>
                  <td className="px-5 py-3">
                    {l.actor ? (
                      <span>
                        <span className="block font-medium text-slate-800">{l.actor.firstName} {l.actor.lastName}</span>
                        <span className="block text-xs text-slate-500">{l.actor.email}</span>
                      </span>
                    ) : (
                      <span className="text-slate-400">Sistem</span>
                    )}
                  </td>
                  <td className="px-5 py-3"><Badge color={color(l.action)}>{ACTION_LABEL[l.action] ?? l.action}</Badge></td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500">
                    {l.metadata ? Object.entries(l.metadata).map(([k, v]) => `${k}: ${String(v)}`).join(" · ") : l.entityType ?? ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  );
}
