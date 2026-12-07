"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RiFileList3Line, RiLiveLine, RiUserLine, RiCheckDoubleLine } from "@remixicon/react";
import { api } from "@/lib/api-client";
import type { AdminStatsDto } from "@/shared/types";
import { Card, PageHeader, PageLoader, StatCard } from "@/components/ui";

const STATUS_COLORS = { draft: "#94a3b8", scheduled: "#0ea5e9", active: "#10b981", closed: "#4f46e5", archived: "#f59e0b" };
const STATUS_NAMES = { draft: "Nacrti", scheduled: "Zakazane", active: "U toku", closed: "Završene", archived: "Arhivirane" };

/** Administratorska kontrolna tabla: statistika sistema i aktivnost. */
export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStatsDto | null>(null);

  useEffect(() => {
    api.get<AdminStatsDto>("/api/admin/stats").then(setStats);
  }, []);

  if (!stats) return <PageLoader />;

  const pollPie = (Object.keys(STATUS_NAMES) as (keyof typeof STATUS_NAMES)[])
    .map((k) => ({ key: k, name: STATUS_NAMES[k], value: stats.polls[k] }))
    .filter((d) => d.value > 0);

  const activity = stats.activity.map((a) => ({ ...a, label: a.date.slice(8, 10) + "." + a.date.slice(5, 7) + "." }));

  return (
    <div>
      <PageHeader title="Kontrolna tabla" description="Pregled korisnika, anketa i aktivnosti na platformi." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Korisnici" value={stats.users.total} icon={<RiUserLine className="size-5" />} hint={`${stats.users.organizers} organizatora · ${stats.users.blocked} blokiranih`} />
        <StatCard label="Ankete" value={stats.polls.total} icon={<RiFileList3Line className="size-5" />} hint={`${stats.polls.draft} nacrta`} />
        <StatCard label="Aktivne sada" value={stats.polls.active} icon={<RiLiveLine className="size-5" />} hint={`${stats.polls.scheduled} zakazanih`} />
        <StatCard label="Ukupno glasova" value={stats.votes.total} icon={<RiCheckDoubleLine className="size-5" />} hint={`${stats.votes.last7Days} u poslednjih 7 dana`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card className="p-6">
          <h2 className="font-semibold text-slate-900">Aktivnost u poslednjih 14 dana</h2>
          <p className="text-sm text-slate-500">Broj glasova i novih korisnika po danu</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activity} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gVotes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip />
                <Area type="monotone" dataKey="votes" name="Glasovi" stroke="#4f46e5" strokeWidth={2} fill="url(#gVotes)" />
                <Area type="monotone" dataKey="newUsers" name="Novi korisnici" stroke="#10b981" strokeWidth={2} fill="url(#gUsers)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold text-slate-900">Ankete po statusu</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pollPie} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>
                  {pollPie.map((d) => <Cell key={d.key} fill={STATUS_COLORS[d.key]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 space-y-1.5 text-sm">
            {pollPie.map((d) => (
              <li key={d.key} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="size-2.5 rounded-full" style={{ background: STATUS_COLORS[d.key] }} />
                  {d.name}
                </span>
                <span className="font-medium text-slate-800">{d.value}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-6 p-6">
        <h2 className="mb-4 font-semibold text-slate-900">Najaktivnije ankete</h2>
        <ul className="divide-y divide-slate-100">
          {stats.topPolls.map((p, i) => (
            <li key={p.id} className="flex items-center justify-between py-3 text-sm">
              <span className="flex items-center gap-3">
                <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-600">{i + 1}</span>
                <Link href={`/organizator/ankete/${p.id}`} className="font-medium text-slate-800 hover:text-brand-700">{p.title}</Link>
              </span>
              <span className="text-slate-500">{p.votes} glasova</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
