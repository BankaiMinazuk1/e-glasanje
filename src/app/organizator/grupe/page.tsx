"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RiAddLine, RiGroupLine } from "@remixicon/react";
import { ApiError, api } from "@/lib/api-client";
import type { GroupDto } from "@/shared/types";
import { RequireRole } from "@/components/RequireRole";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Button, Card, EmptyState, Input, Modal, PageHeader, PageLoader, Textarea } from "@/components/ui";
import { formatDate } from "@/lib/format";

/** Lista grupa: organizator vidi svoje, administrator sve. */
function GroupsContent() {
  const { user } = useAuth();
  const toast = useToast();
  const [groups, setGroups] = useState<GroupDto[] | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api.get<{ items: GroupDto[] }>("/api/groups").then((d) => setGroups(d.items));
  }, []);
  useEffect(load, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/api/groups", form);
      toast("Grupa je napravljena.");
      setOpen(false);
      setForm({ name: "", description: "" });
      setErrors({});
      load();
    } catch (err) {
      if (err instanceof ApiError && err.details) setErrors(err.details);
      else toast((err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        title="Grupe korisnika"
        description={user?.role === "ADMIN" ? "Sve grupe u sistemu." : "Grupe koje možete pozvati na ograničene ankete, npr. članovi parlamenta."}
        actions={<Button onClick={() => setOpen(true)}><RiAddLine className="size-4" /> Nova grupa</Button>}
      />

      {!groups ? (
        <PageLoader />
      ) : groups.length === 0 ? (
        <EmptyState icon={<RiGroupLine className="size-10" />} title="Nemate grupa" description="Napravite grupu i dodajte članove po email adresi." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <Link key={g.id} href={`/organizator/grupe/${g.id}`} className="group">
              <Card className="h-full p-5 transition-all group-hover:-translate-y-0.5 group-hover:shadow-md">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                    <RiGroupLine className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900 group-hover:text-brand-700">{g.name}</h3>
                    {g.description && <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{g.description}</p>}
                  </div>
                </div>
                <div className="mt-4 flex justify-between text-xs text-slate-500">
                  <span>{g.memberCount} članova</span>
                  <span>{user?.role === "ADMIN" ? `${g.owner.firstName} ${g.owner.lastName}` : formatDate(g.createdAt)}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Nova grupa">
        <form onSubmit={create} className="space-y-4">
          <Input label="Naziv" value={form.name} error={errors.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
          <Textarea label="Opis (opciono)" value={form.description} error={errors.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Otkaži</Button>
            <Button type="submit" loading={saving}>Napravi</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function GroupsPage() {
  return (
    <RequireRole roles={["ORGANIZER", "ADMIN"]}>
      <GroupsContent />
    </RequireRole>
  );
}
