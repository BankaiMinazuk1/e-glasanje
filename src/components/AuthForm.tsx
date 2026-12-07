"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/lib/api-client";
import { loginSchema, registerSchema } from "@/lib/validation";
import { useAuth } from "./providers/AuthProvider";
import { useToast } from "./providers/ToastProvider";
import { Logo } from "./layout/Navbar";
import { Button, Card, ErrorBox, Input } from "./ui";

/**
 * Zajednička forma za prijavu i registraciju (kao AuthForm u skripti).
 * Validacija koristi iste Zod šeme kao server (lib/validation.ts).
 */
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");

  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const update = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: "" }));
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    // 1) validacija na klijentu
    const schema = mode === "login" ? loginSchema : registerSchema;
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
      setErrors(fieldErrors);
      return;
    }

    // 2) poziv API-ja
    setLoading(true);
    try {
      const user =
        mode === "login" ? await login(form.email, form.password) : await register(form);
      toast(mode === "login" ? `Dobro došli, ${user.firstName}!` : "Nalog je napravljen. Dobro došli!");
      // preusmeravamo samo na lokalne putanje (zaštita od "open redirect")
      const target = next && next.startsWith("/") && !next.startsWith("//") ? next : user.role === "ADMIN" ? "/admin" : user.role === "ORGANIZER" ? "/organizator" : "/moja-glasanja";
      router.push(target);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details) setErrors(err.details);
        setFormError(err.message);
      } else setFormError("Došlo je do greške. Pokušajte ponovo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-gradient-to-b from-brand-50 to-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo />
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">
            {mode === "login" ? "Prijavite se na nalog" : "Napravite nalog"}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {mode === "login" ? "Nemate nalog? " : "Već imate nalog? "}
            <Link
              href={mode === "login" ? `/registracija${next ? `?next=${encodeURIComponent(next)}` : ""}` : `/prijava${next ? `?next=${encodeURIComponent(next)}` : ""}`}
              className="font-medium text-brand-600 hover:text-brand-700"
            >
              {mode === "login" ? "Registrujte se" : "Prijavite se"}
            </Link>
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === "register" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Ime" value={form.firstName} onChange={update("firstName")} error={errors.firstName} autoComplete="given-name" />
                <Input label="Prezime" value={form.lastName} onChange={update("lastName")} error={errors.lastName} autoComplete="family-name" />
              </div>
            )}
            <Input label="Email" type="email" value={form.email} onChange={update("email")} error={errors.email} autoComplete="email" />
            <Input
              label="Lozinka"
              type="password"
              value={form.password}
              onChange={update("password")}
              error={errors.password}
              hint={mode === "register" ? "Najmanje 8 znakova, bar jedno slovo i jedan broj." : undefined}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
            {formError && <ErrorBox message={formError} />}
            <Button type="submit" className="w-full" size="lg" loading={loading}>
              {mode === "login" ? "Prijava" : "Registracija"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
