"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { RiArrowLeftLine, RiDeleteBin6Line, RiUserAddLine } from "@remixicon/react";
import { ApiError, api } from "@/lib/api-client";
import type { GroupDetailDto } from "@/shared/types";
import { RequireRole } from "@/components/RequireRole";
import { useToast } from "@/components/providers/ToastProvider";
import { Avatar, Button, Card, ConfirmDialog, EmptyState, Input, PageLoader, Textarea } from "@/components/ui";
import { formatDate } from "@/lib/format";

function GroupContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [group, setGroup] = useState<GroupDetailDto | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [edit, setEdit] = useState({ name: "", description: "" });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    try {
      const g = await api.get<GroupDetailDto>(`/api/groups/${id}`);
      setGroup(g);
      setEdit({ name: g.name, description: g.description ?? "" });
    } catch {
      setNotFound(true);
    }
  }, [id]);
  useEffect(() => {
    api
      .get<GroupDetailDto>(`/api/groups/${id}`)
      .then((g) => {
        setGroup(g);
        setEdit({ name: g.name, description: g.description ?? "" });
      })
      .catch(() => setNotFound(true));
  }, [id]);

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    setEmailError("");
    try {
      await api.post(`/api/groups/${id}/members`, { email });
      toast("Član je dodat.");
      setEmail("");
      load();
    } catch (err) {
      const e2 = err as ApiError;
      setEmailError(e2.details?.email ?? e2.message);
    }
  }

  async function removeMember(userId: string) {
    await api.delete(`/api/groups/${id}/members/${userId}`);
    load();
  }

  async function saveInfo(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.put(`/api/groups/${id}`, edit);
      toast("Grupa je sačuvana.");
      load();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  async function deleteGroup() {
    await api.delete(`/api/groups/${id}`);
    toast("Grupa je obrisana.");
    router.push("/organizator/grupe");
  }

  if (notFound) return <div className="mx-auto max-w-2xl px-4 py-16"><EmptyState title="Grupa nije pronađena" /></div>;
  if (!group) return <PageLoader />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/organizator/grupe" className="mb-6 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <RiArrowLeftLine className="size-4" /> Grupe
      </Link>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{group.name}</h1>
          <p className="mt-1 text-sm text-slate-500">{group.memberCount} članova · vlasnik {group.owner.firstName} {group.owner.lastName}</p>
        </div>
        <Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setConfirmDelete(true)}>
          <RiDeleteBin6Line className="size-4" /> Obriši grupu
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <div className="border-b border-slate-100 p-5">
            <form onSubmit={addMember} className="flex items-start gap-2">
              <div className="flex-1">
                <Input type="email" placeholder="email@primer.rs" value={email} onChange={(e) => setEmail(e.target.value)} error={emailError} aria-label="Email novog člana" />
              </div>
              <Button type="submit"><RiUserAddLine className="size-4" /> Dodaj</Button>
            </form>
          </div>
          {group.members.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">Grupa nema članova.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {group.members.map((m) => (
                <li key={m.id} className="flex items-center justify-between px-5 py-3">
                  <span className="flex items-center gap-3">
                    <Avatar firstName={m.firstName} lastName={m.lastName} size="sm" />
                    <span>
                      <span className="block text-sm font-medium text-slate-800">{m.firstName} {m.lastName}</span>
                      <span className="block text-xs text-slate-500">{m.email} · od {formatDate(m.addedAt)}</span>
                    </span>
                  </span>
                  <Button variant="ghost" size="sm" className="text-rose-600 hover:bg-rose-50" onClick={() => removeMember(m.id)}>Ukloni</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="h-fit p-5">
          <h2 className="mb-3 font-semibold text-slate-900">Podaci o grupi</h2>
          <form onSubmit={saveInfo} className="space-y-3">
            <Input label="Naziv" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            <Textarea label="Opis" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} rows={3} />
            <Button type="submit" className="w-full">Sačuvaj</Button>
          </form>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Brisanje grupe"
        message="Grupa i njeni pozivi na ankete biće obrisani. Članovi koji su već glasali zadržavaju svoje glasove."
        confirmLabel="Obriši"
        danger
        onConfirm={deleteGroup}
        onClose={() => setConfirmDelete(false)}
      />
    </div>
  );
}

export default function GroupPage() {
  return (
    <RequireRole roles={["ORGANIZER", "ADMIN"]}>
      <GroupContent />
    </RequireRole>
  );
}
