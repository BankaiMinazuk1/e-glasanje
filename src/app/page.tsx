"use client";

import { useEffect, useState } from "react";
import {
  RiArrowRightLine,
  RiBarChartGroupedLine,
  RiEyeOffLine,
  RiFingerprintLine,
  RiListCheck3,
  RiTimerLine,
  RiUserFollowLine,
} from "@remixicon/react";
import { api } from "@/lib/api-client";
import type { Paginated, PollSummaryDto } from "@/shared/types";
import { useAuth } from "@/components/providers/AuthProvider";
import { PollCard, PollCardSkeleton } from "@/components/polls/PollBits";
import { Card, LinkButton } from "@/components/ui";

const FEATURES = [
  {
    icon: RiFingerprintLine,
    title: "Jedan glas po korisniku",
    text: "Pravo glasa je vezano za nalog, a baza podataka garantuje da niko ne može da glasa dva puta.",
  },
  {
    icon: RiEyeOffLine,
    title: "Tajnost glasa",
    text: "Kod anonimnih anketa sistem zna da ste glasali, ali ne i kako. Ni organizator ni administrator ne vide vaš izbor.",
  },
  {
    icon: RiBarChartGroupedLine,
    title: "Rezultati uživo",
    text: "Grafikoni se osvežavaju u realnom vremenu, čim neko glasa, bez ponovnog učitavanja stranice.",
  },
  {
    icon: RiTimerLine,
    title: "Vremensko ograničenje",
    text: "Glasanje se automatski otvara i zatvara u zadato vreme. Glasovi posle roka se odbijaju.",
  },
  {
    icon: RiListCheck3,
    title: "Pet tipova pitanja",
    text: "Jedan izbor, više izbora, rangiranje, ocena na skali i slobodan tekst.",
  },
  {
    icon: RiUserFollowLine,
    title: "Kontrola pristupa",
    text: "Javne ankete ili glasanja samo za pozvane korisnike i grupe, npr. članove parlamenta.",
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const [polls, setPolls] = useState<PollSummaryDto[] | null>(null);

  useEffect(() => {
    api
      .get<Paginated<PollSummaryDto>>("/api/polls?status=ACTIVE&sort=popular&pageSize=3")
      .then((d) => setPolls(d.items))
      .catch(() => setPolls([]));
  }, []);

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-slate-50">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-r from-brand-200/50 via-violet-200/40 to-sky-200/40 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-brand-700 shadow-sm ring-1 ring-brand-100">
              <span className="live-dot size-1.5 rounded-full bg-emerald-500" /> Rezultati u realnom vremenu
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
              Glasanje kome se{" "}
              <span className="bg-gradient-to-r from-brand-600 to-violet-600 bg-clip-text text-transparent">može verovati</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
              Napravite glasanje ili anketu za nekoliko minuta. Jedan glas po osobi, tajnost glasa i rezultati
              koji se osvežavaju uživo, za studentske parlamente, udruženja, katedre i timove.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              {user ? (
                <LinkButton href={user.role === "VOTER" ? "/moja-glasanja" : "/organizator"} size="lg">
                  {user.role === "VOTER" ? "Moja glasanja" : "Moje ankete"} <RiArrowRightLine className="size-5" />
                </LinkButton>
              ) : (
                <LinkButton href="/registracija" size="lg">
                  Napravite besplatan nalog <RiArrowRightLine className="size-5" />
                </LinkButton>
              )}
              <LinkButton href="/ankete" variant="outline" size="lg">
                Istražite javne ankete
              </LinkButton>
            </div>
          </div>

          {/* mali prikaz rezultata kao ilustracija */}
          <div className="mx-auto mt-16 max-w-3xl">
            <Card className="p-6 shadow-xl shadow-brand-900/5">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Primer · Izbor predsednika</p>
                  <p className="font-semibold text-slate-900">Za koga glasate?</p>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                  <span className="live-dot size-2 rounded-full bg-emerald-500" /> Uživo
                </span>
              </div>
              {[
                ["Jovana Ristić", 48, "#4f46e5"],
                ["Petar Simić", 35, "#0ea5e9"],
                ["Ivana Kostić", 17, "#10b981"],
              ].map(([name, pct, color]) => (
                <div key={name as string} className="mb-3">
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium text-slate-700">{name}</span>
                    <span className="text-slate-500">{pct}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color as string }} />
                  </div>
                </div>
              ))}
            </Card>
          </div>
        </div>
      </section>

      {/* FUNKCIONALNOSTI */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Sve što je potrebno za pošteno glasanje</h2>
          <p className="mt-3 text-slate-600">Bezbednost i tajnost glasa su ugrađeni u sam sistem, a ne samo u interfejs.</p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Card key={f.title} className="p-6">
              <div className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <f.icon className="size-6" />
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{f.text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* AKTIVNE ANKETE */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Aktivne javne ankete</h2>
              <p className="mt-1 text-slate-500">Uključite se i pratite rezultate uživo.</p>
            </div>
            <LinkButton href="/ankete" variant="ghost">
              Sve ankete <RiArrowRightLine className="size-4" />
            </LinkButton>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {polls === null
              ? Array.from({ length: 3 }).map((_, i) => <PollCardSkeleton key={i} />)
              : polls.length === 0
                ? <p className="text-slate-500">Trenutno nema aktivnih javnih anketa.</p>
                : polls.map((p) => <PollCard key={p.id} poll={p} />)}
          </div>
        </div>
      </section>

      {/* KAKO RADI */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Kako funkcioniše</h2>
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {[
            ["1", "Napravite anketu", "Dodajte pitanja, izaberite ko sme da glasa, da li je glasanje tajno i kada počinje i završava se."],
            ["2", "Pozovite učesnike", "Pozovite pojedince ili cele grupe. Svako dobija pravo na tačno jedan glas."],
            ["3", "Pratite rezultate", "Rezultati se osvežavaju uživo. Po završetku ih izvezite u CSV."],
          ].map(([n, t, d]) => (
            <div key={n} className="text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-violet-600 text-lg font-bold text-white shadow-lg shadow-brand-600/20">
                {n}
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">{t}</h3>
              <p className="mx-auto mt-1.5 max-w-xs text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
