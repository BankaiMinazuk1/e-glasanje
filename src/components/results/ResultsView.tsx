"use client";

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RiBarChartBoxLine, RiDoubleQuotesL, RiTrophyLine } from "@remixicon/react";
import type { PollResultsDto, QuestionResultDto } from "@/shared/types";
import { Badge, Card, EmptyState } from "@/components/ui";
import { QUESTION_TYPE_LABEL, formatDateTime, pluralGlas } from "@/lib/format";

/** Paleta za grafikone (dobro se razlikuju i na svetloj pozadini). */
const COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6", "#f97316"];

/**
 * Prikaz rezultata ankete: za svako pitanje grafikon prema tipu pitanja.
 * Komponenta samo prikazuje podatke, a odakle stižu (API ili SSE) odlučuje roditelj.
 */
export function ResultsView({ results, live }: { results: PollResultsDto; live?: boolean }) {
  return (
    <div className="space-y-6">
      <SummaryBar results={results} live={live} />
      {results.questions.map((q, i) => (
        <Card key={q.questionId} className="p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Pitanje {i + 1} · {QUESTION_TYPE_LABEL[q.type]}
              </p>
              <h3 className="mt-1 text-lg font-semibold text-slate-900">{q.text}</h3>
            </div>
            <Badge>{q.answeredCount} odgovora</Badge>
          </div>
          {q.answeredCount === 0 ? (
            <p className="text-sm text-slate-500">Još nema odgovora na ovo pitanje.</p>
          ) : (
            <QuestionResult q={q} />
          )}
        </Card>
      ))}
    </div>
  );
}

function SummaryBar({ results, live }: { results: PollResultsDto; live?: boolean }) {
  return (
    <Card className="flex flex-wrap items-center gap-6 p-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Ukupno</p>
        <p className="text-2xl font-bold text-slate-900">{pluralGlas(results.totalVotes)}</p>
      </div>
      {results.turnoutPercent !== null && results.eligibleCount !== null && (
        <div className="min-w-48 flex-1">
          <div className="mb-1 flex justify-between text-xs text-slate-500">
            <span>Izlaznost</span>
            <span className="font-medium text-slate-700">
              {results.turnoutPercent}% ({results.totalVotes}/{results.eligibleCount})
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500 transition-all duration-700"
              style={{ width: `${Math.min(100, results.turnoutPercent)}%` }}
            />
          </div>
        </div>
      )}
      <div className="ml-auto text-right">
        {live ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
            <span className="live-dot size-2 rounded-full bg-emerald-500" /> Uživo
          </span>
        ) : (
          <span className="text-xs text-slate-400">Ažurirano {formatDateTime(results.generatedAt)}</span>
        )}
      </div>
    </Card>
  );
}

function QuestionResult({ q }: { q: QuestionResultDto }) {
  switch (q.type) {
    case "SINGLE_CHOICE":
      return (
        <div className="grid items-center gap-6 lg:grid-cols-[1fr_240px]">
          <OptionBars options={q.options} />
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={q.options.filter((o) => o.count > 0)}
                  dataKey="count"
                  nameKey="text"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                  isAnimationActive
                >
                  {q.options
                    .filter((o) => o.count > 0)
                    .map((o) => (
                      <Cell key={o.optionId} fill={COLORS[q.options.indexOf(o) % COLORS.length]} />
                    ))}
                </Pie>
                <Tooltip formatter={(v) => [`${v}`, "Glasova"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      );

    case "MULTIPLE_CHOICE":
      return (
        <div className="space-y-4">
          <p className="text-xs text-slate-500">Procenat ispitanika koji su izabrali opciju (moguće je više izbora).</p>
          <OptionBars options={q.options} />
        </div>
      );

    case "RANKING": {
      const max = Math.max(1, ...q.ranking.map((r) => r.points));
      return (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">Borda bodovanje: prvo mesto donosi najviše bodova.</p>
          {q.ranking.map((r, i) => (
            <div key={r.optionId} className="flex items-center gap-3">
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                  i === 0 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"
                }`}
              >
                {i === 0 ? <RiTrophyLine className="size-4" /> : i + 1}
              </span>
              <div className="flex-1">
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium text-slate-800">{r.text}</span>
                  <span className="text-slate-500">
                    {r.points} bod. · prosečno {r.averageRank ?? "-"}. mesto
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-brand-500 transition-all duration-700" style={{ width: `${(r.points / max) * 100}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      );
    }

    case "RATING":
      return (
        <div className="grid items-center gap-6 md:grid-cols-[180px_1fr]">
          <div className="rounded-2xl bg-brand-50 p-5 text-center">
            <p className="text-xs font-medium uppercase tracking-wide text-brand-600">Prosečna ocena</p>
            <p className="mt-1 text-4xl font-bold text-brand-700">{q.average ?? "-"}</p>
            <p className="text-xs text-brand-600/80">
              na skali {q.scaleMin}–{q.scaleMax}
            </p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={q.distribution} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="value" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip formatter={(v) => [`${v}`, "Broj ocena"]} labelFormatter={(l) => `Ocena ${l}`} cursor={{ fill: "#eef2ff" }} />
                <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            {(q.scaleMinLabel || q.scaleMaxLabel) && (
              <div className="flex justify-between px-4 text-xs text-slate-400">
                <span>{q.scaleMinLabel}</span>
                <span>{q.scaleMaxLabel}</span>
              </div>
            )}
          </div>
        </div>
      );

    case "TEXT":
      return (
        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {q.answers.map((a, i) => (
            <div key={i} className="flex gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
              <RiDoubleQuotesL className="size-4 shrink-0 text-slate-300" />
              <span className="whitespace-pre-wrap break-words">{a}</span>
            </div>
          ))}
        </div>
      );
  }
}

function OptionBars({ options }: { options: { optionId: string; text: string; count: number; percent: number }[] }) {
  const maxCount = Math.max(...options.map((o) => o.count));
  return (
    <div className="space-y-3">
      {options.map((o, i) => (
        <div key={o.optionId}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 font-medium text-slate-800">
              <span className="size-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
              {o.text}
              {o.count === maxCount && maxCount > 0 && <Badge color="green">Vodi</Badge>}
            </span>
            <span className="shrink-0 tabular-nums text-slate-500">
              {o.percent}% · {o.count}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{ width: `${o.percent}%`, background: COLORS[i % COLORS.length] }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ResultsLocked({ message }: { message: string }) {
  return (
    <EmptyState
      icon={<RiBarChartBoxLine className="size-10" />}
      title="Rezultati još nisu dostupni"
      description={message}
    />
  );
}
