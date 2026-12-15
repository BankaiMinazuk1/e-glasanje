"use client";

import { useCallback, useEffect, useState } from "react";
import { RiSearchLine } from "@remixicon/react";
import { api, qs } from "@/lib/api-client";
import type { Paginated, UserDto, UserRole } from "@/shared/types";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Avatar, Badge, Button, Card, ConfirmDialog, PageHeader, Pagination } from "@/components/ui";
import { useDebounce } from "@/hooks/useDebounce";
import { ROLE_LABEL, formatDate, formatRelative } from "@/lib/format";

type AdminUser = UserDto & { pollCount: number; voteCount: number };

/** Upravljanje korisnicima: pretraga, promena uloge, blokiranje i brisanje. */
export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<AdminUser> | null>(null);
  const [toDelete, setToDelete] = useState<AdminUser | null>(null);
  const debouncedQ = useDebounce(q, 300);

  const load = useCallback(() => {
    api.get<Paginated<AdminUser>>(`/api/admin/users${qs({ q: debouncedQ, role, page, pageSize: 15 })}`).then(setData);
  }, [debouncedQ, role, page]);

  // vraćanje na prvu stranu pri promeni filtera (podešavanje state-a tokom rendera, bez efekta)
  const filterKey = [debouncedQ, role].join("|");
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }
  useEffect(load, [load]);

  async function update(u: AdminUser, body: { role?: UserRole; isBlocked?: boolean }) {
    try {
      await api.patch(`/api/admin/users/${u.id}`, body);
      toast(body.role ? `Uloga promenjena u: ${ROLE_LABEL[body.role]}.` : body.isBlocked ? "Korisnik je blokiran." : "Korisnik je odblokiran.");
      load();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  async function remove() {
    if (!toDelete) return;
    try {
      await api.delete(`/api/admin/users/${toDelete.id}`);
      toast("Korisnik je obrisan.");
      setToDelete(null);
      load();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  return (
    <div>
      <PageHeader title="Korisnici" description="Dodela uloga, blokiranje i brisanje naloga." />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <RiSearchLine className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ime, prezime ili email..." aria-label="Pretraga korisnika" className="h-10 w-full rounded-xl border-0 bg-white pl-9 pr-3 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-brand-500 focus:outline-none" />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Uloga" className="h-10 rounded-xl border-0 bg-white px-3 text-sm ring-1 ring-slate-300">
          <option value="">Sve uloge</option>
          <option value="VOTER">Glasači</option>
          <option value="ORGANIZER">Organizatori</option>
          <option value="ADMIN">Administratori</option>
        </select>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Korisnik</th>
                <th className="px-5 py-3">Uloga</th>
                <th className="px-5 py-3">Aktivnost</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Akcije</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.items.map((u) => {
                const self = u.id === me?.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-3">
                        <Avatar firstName={u.firstName} lastName={u.lastName} size="sm" />
                        <span>
                          <span className="block font-medium text-slate-800">{u.firstName} {u.lastName} {self && <span className="text-xs text-slate-400">(vi)</span>}</span>
                          <span className="block text-xs text-slate-500">{u.email} · od {formatDate(u.createdAt)}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={u.role}
                        disabled={self}
                        onChange={(e) => update(u, { role: e.target.value as UserRole })}
                        aria-label={`Uloga za ${u.email}`}
                        className="rounded-lg border-0 bg-white py-1.5 pl-2 pr-7 text-sm ring-1 ring-slate-300 disabled:bg-slate-50"
                      >
                        <option value="VOTER">Glasač</option>
                        <option value="ORGANIZER">Organizator</option>
                        <option value="ADMIN">Administrator</option>
                      </select>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {u.pollCount} anketa · {u.voteCount} glasova
                      <span className="block">{u.lastLoginAt ? `prijava ${formatRelative(u.lastLoginAt)}` : "nije se prijavljivao"}</span>
                    </td>
                    <td className="px-5 py-3">{u.isBlocked ? <Badge color="rose">Blokiran</Badge> : <Badge color="green">Aktivan</Badge>}</td>
                    <td className="px-5 py-3 text-right">
                      {!self && (
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="outline" onClick={() => update(u, { isBlocked: !u.isBlocked })}>
                            {u.isBlocked ? "Odblokiraj" : "Blokiraj"}
                          </Button>
                          <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setToDelete(u)}>Obriši</Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {data && data.items.length === 0 && <p className="p-5 text-sm text-slate-500">Nema korisnika koji odgovaraju pretrazi.</p>}
      </Card>
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}

      <ConfirmDialog
        open={!!toDelete}
        title="Brisanje korisnika"
        message={<>Nalog <strong>{toDelete?.email}</strong> biće trajno obrisan, zajedno sa anketama i grupama koje je napravio. Anonimni glasovi ostaju u rezultatima.</>}
        confirmLabel="Obriši"
        danger
        onConfirm={remove}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
