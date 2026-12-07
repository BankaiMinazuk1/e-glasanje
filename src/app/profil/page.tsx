"use client";

import { useState } from "react";
import { ApiError, api } from "@/lib/api-client";
import { ROLE_LABEL, formatDate } from "@/lib/format";
import { changePasswordSchema, updateProfileSchema } from "@/lib/validation";
import type { UserDto } from "@/shared/types";
import { RequireRole } from "@/components/RequireRole";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Avatar, Badge, Button, Card, Input, PageHeader } from "@/components/ui";

function zodErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) out[String(i.path[0])] ??= i.message;
  return out;
}

function ProfileContent() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({ firstName: user!.firstName, lastName: user!.lastName });
  const [pErrors, setPErrors] = useState<Record<string, string>>({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [savingPw, setSavingPw] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const parsed = updateProfileSchema.safeParse(profile);
    if (!parsed.success) return setPErrors(zodErrors(parsed.error.issues));
    setSavingProfile(true);
    try {
      const { user: u } = await api.patch<{ user: UserDto }>("/api/users/me", parsed.data);
      setUser(u);
      toast("Profil je sačuvan.");
    } catch (err) {
      if (err instanceof ApiError && err.details) setPErrors(err.details);
      toast((err as Error).message, "error");
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    const parsed = changePasswordSchema.safeParse(pw);
    const errs = parsed.success ? {} : zodErrors(parsed.error.issues);
    if (pw.newPassword !== pw.confirm) errs.confirm = "Lozinke se ne poklapaju.";
    if (Object.keys(errs).length) return setPwErrors(errs);
    setSavingPw(true);
    try {
      await api.patch("/api/users/me/password", { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      setPwErrors({});
      toast("Lozinka je promenjena.");
    } catch (err) {
      if (err instanceof ApiError && err.details) setPwErrors(err.details);
      else toast((err as Error).message, "error");
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader title="Profil" description="Lični podaci i bezbednost naloga." />

      <Card className="mb-6 flex items-center gap-4 p-6">
        <Avatar firstName={user!.firstName} lastName={user!.lastName} />
        <div className="flex-1">
          <p className="font-semibold text-slate-900">
            {user!.firstName} {user!.lastName}
          </p>
          <p className="text-sm text-slate-500">{user!.email}</p>
        </div>
        <div className="text-right">
          <Badge color="brand">{ROLE_LABEL[user!.role]}</Badge>
          <p className="mt-1 text-xs text-slate-400">Član od {formatDate(user!.createdAt)}</p>
        </div>
      </Card>

      <Card className="mb-6 p-6">
        <h2 className="mb-4 font-semibold text-slate-900">Lični podaci</h2>
        <form onSubmit={saveProfile} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Ime" value={profile.firstName} error={pErrors.firstName} onChange={(e) => setProfile({ ...profile, firstName: e.target.value })} />
            <Input label="Prezime" value={profile.lastName} error={pErrors.lastName} onChange={(e) => setProfile({ ...profile, lastName: e.target.value })} />
          </div>
          <Input label="Email" value={user!.email} disabled hint="Email adresa se ne može menjati." />
          <div className="flex justify-end">
            <Button type="submit" loading={savingProfile}>Sačuvaj</Button>
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 font-semibold text-slate-900">Promena lozinke</h2>
        <form onSubmit={savePassword} className="space-y-4" noValidate>
          <Input label="Trenutna lozinka" type="password" autoComplete="current-password" value={pw.currentPassword} error={pwErrors.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Nova lozinka" type="password" autoComplete="new-password" value={pw.newPassword} error={pwErrors.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            <Input label="Ponovite novu lozinku" type="password" autoComplete="new-password" value={pw.confirm} error={pwErrors.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={savingPw}>Promeni lozinku</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireRole>
      <ProfileContent />
    </RequireRole>
  );
}
