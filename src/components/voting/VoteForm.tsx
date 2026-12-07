"use client";

import { useState } from "react";
import { RiArrowDownLine, RiArrowUpLine, RiCheckLine, RiEyeOffLine, RiShieldCheckLine } from "@remixicon/react";
import type { PollDetailDto, QuestionDto } from "@/shared/types";
import { ApiError, api } from "@/lib/api-client";
import { Button, Card, ConfirmDialog, ErrorBox, cn } from "@/components/ui";
import { QUESTION_TYPE_LABEL } from "@/lib/format";

/** Odgovor u formi pre slanja; oblik odgovara voteInputSchema na serveru. */
type Answer = { optionId?: string; optionIds?: string[]; value?: number; text?: string };

/**
 * Forma za glasanje. Za svaki tip pitanja prikazuje odgovarajuću kontrolu,
 * proverava obavezna pitanja pre slanja i traži potvrdu (glas je konačan).
 */
export function VoteForm({ poll, onVoted }: { poll: PollDetailDto; onVoted: () => void }) {
  // početno stanje: rangiranje kreće od redosleda koji je zadao organizator
  const [answers, setAnswers] = useState<Record<string, Answer>>(() =>
    Object.fromEntries(
      poll.questions
        .filter((q) => q.type === "RANKING")
        .map((q) => [q.id, { optionIds: q.options.map((o) => o.id) }]),
    ),
  );
  const [touchedRanking, setTouchedRanking] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const setAnswer = (qid: string, a: Answer) => {
    setAnswers((prev) => ({ ...prev, [qid]: a }));
    setErrors((prev) => ({ ...prev, [qid]: "" }));
  };

  /** Provera na klijentu (iste provere radi i server). */
  function validate() {
    const errs: Record<string, string> = {};
    for (const q of poll.questions) {
      const a = answers[q.id];
      if (q.type === "SINGLE_CHOICE" && q.isRequired && !a?.optionId) errs[q.id] = "Izaberite jednu opciju.";
      if (q.type === "MULTIPLE_CHOICE") {
        const n = a?.optionIds?.length ?? 0;
        const min = q.minChoices ?? 1;
        const max = q.maxChoices ?? q.options.length;
        if ((q.isRequired || n > 0) && n < min) errs[q.id] = `Izaberite najmanje ${min}.`;
        if (n > max) errs[q.id] = `Možete izabrati najviše ${max}.`;
      }
      if (q.type === "RATING" && q.isRequired && a?.value === undefined) errs[q.id] = "Izaberite ocenu.";
      if (q.type === "TEXT" && q.isRequired && !a?.text?.trim()) errs[q.id] = "Unesite odgovor.";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (validate()) setConfirmOpen(true);
    else setFormError("Proverite označena pitanja.");
  }

  async function submit() {
    setSubmitting(true);
    try {
      const payload = poll.questions
        .map((q) => {
          const a = answers[q.id];
          if (!a) return null;
          // neobavezno rangiranje koje korisnik nije dirao ne šaljemo
          if (q.type === "RANKING" && !q.isRequired && !touchedRanking[q.id]) return null;
          return { questionId: q.id, ...a };
        })
        .filter(Boolean);
      await api.post(`/api/polls/${poll.id}/votes`, { answers: payload });
      setConfirmOpen(false);
      onVoted();
    } catch (err) {
      setConfirmOpen(false);
      if (err instanceof ApiError) {
        if (err.details) setErrors(err.details);
        setFormError(err.message);
      } else setFormError("Glas nije poslat. Pokušajte ponovo.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-brand-800 ring-1 ring-brand-100">
        {poll.isAnonymous ? <RiEyeOffLine className="mt-0.5 size-5 shrink-0" /> : <RiShieldCheckLine className="mt-0.5 size-5 shrink-0" />}
        <p>
          {poll.isAnonymous ? (
            <>
              <strong>Anonimno glasanje.</strong> Sistem beleži samo da ste glasali, ne i kako. Vaš glas niko ne može da poveže sa vama.
            </>
          ) : (
            <>
              <strong>Poimenično glasanje.</strong> Organizator će videti vaše odgovore uz vaše ime.
            </>
          )}{" "}
          Glas se može predati samo jednom i ne može se menjati.
        </p>
      </div>

      {poll.questions.map((q, i) => (
        <Card key={q.id} className={cn("p-6", errors[q.id] && "ring-rose-300")}>
          <div className="mb-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Pitanje {i + 1} od {poll.questions.length} · {QUESTION_TYPE_LABEL[q.type]}
              {!q.isRequired && " · neobavezno"}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">
              {q.text} {q.isRequired && <span className="text-rose-500">*</span>}
            </h3>
            {q.description && <p className="mt-1 text-sm text-slate-500">{q.description}</p>}
          </div>
          <QuestionInput
            q={q}
            value={answers[q.id]}
            onChange={(a) => {
              if (q.type === "RANKING") setTouchedRanking((t) => ({ ...t, [q.id]: true }));
              setAnswer(q.id, a);
            }}
          />
          {errors[q.id] && <p className="mt-3 text-sm text-rose-600">{errors[q.id]}</p>}
        </Card>
      ))}

      {formError && <ErrorBox message={formError} />}

      <div className="flex justify-end">
        <Button type="submit" size="lg">
          <RiCheckLine className="size-5" /> Predaj glas
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Potvrda glasanja"
        message="Da li ste sigurni? Nakon slanja glas se ne može promeniti."
        confirmLabel="Da, pošalji glas"
        loading={submitting}
        onConfirm={submit}
        onClose={() => setConfirmOpen(false)}
      />
    </form>
  );
}

function QuestionInput({ q, value, onChange }: { q: QuestionDto; value?: Answer; onChange: (a: Answer) => void }) {
  switch (q.type) {
    case "SINGLE_CHOICE":
      return (
        <div className="grid gap-2" role="radiogroup">
          {q.options.map((o) => {
            const checked = value?.optionId === o.id;
            return (
              <label
                key={o.id}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl p-3.5 ring-1 transition-colors",
                  checked ? "bg-brand-50 ring-2 ring-brand-500" : "ring-slate-200 hover:bg-slate-50",
                )}
              >
                <input
                  type="radio"
                  name={q.id}
                  checked={checked}
                  onChange={() => onChange({ optionId: o.id })}
                  className="size-4 accent-brand-600"
                />
                <span className="text-sm font-medium text-slate-800">{o.text}</span>
              </label>
            );
          })}
        </div>
      );

    case "MULTIPLE_CHOICE": {
      const selected = value?.optionIds ?? [];
      const max = q.maxChoices ?? q.options.length;
      return (
        <div className="space-y-2">
          <p className="text-xs text-slate-500">
            Izaberite {q.minChoices && q.minChoices > 1 ? `od ${q.minChoices} ` : ""}do {max} opcija · izabrano {selected.length}
          </p>
          <div className="grid gap-2">
            {q.options.map((o) => {
              const checked = selected.includes(o.id);
              const disabled = !checked && selected.length >= max;
              return (
                <label
                  key={o.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl p-3.5 ring-1 transition-colors",
                    checked ? "bg-brand-50 ring-2 ring-brand-500" : "ring-slate-200 hover:bg-slate-50",
                    disabled && "cursor-not-allowed opacity-50",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() =>
                      onChange({ optionIds: checked ? selected.filter((x) => x !== o.id) : [...selected, o.id] })
                    }
                    className="size-4 rounded accent-brand-600"
                  />
                  <span className="text-sm font-medium text-slate-800">{o.text}</span>
                </label>
              );
            })}
          </div>
        </div>
      );
    }

    case "RANKING": {
      const order = value?.optionIds ?? q.options.map((o) => o.id);
      const move = (from: number, to: number) => {
        const next = [...order];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        onChange({ optionIds: next });
      };
      return (
        <div className="space-y-2">
          <p className="text-xs text-slate-500">Strelicama poređajte opcije: na vrhu je ono što vam je najvažnije.</p>
          <ol className="space-y-2">
            {order.map((id, i) => {
              const opt = q.options.find((o) => o.id === id)!;
              return (
                <li key={id} className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">{i + 1}</span>
                  <span className="flex-1 text-sm font-medium text-slate-800">{opt.text}</span>
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label={`Pomeri gore: ${opt.text}`}>
                    <RiArrowUpLine className="size-4" />
                  </button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === order.length - 1} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label={`Pomeri dole: ${opt.text}`}>
                    <RiArrowDownLine className="size-4" />
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      );
    }

    case "RATING": {
      const min = q.scaleMin ?? 1;
      const max = q.scaleMax ?? 5;
      const values = Array.from({ length: max - min + 1 }, (_, i) => min + i);
      return (
        <div>
          <div className="flex flex-wrap gap-2">
            {values.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onChange({ value: v })}
                aria-pressed={value?.value === v}
                className={cn(
                  "flex size-11 items-center justify-center rounded-xl text-sm font-semibold ring-1 transition-colors",
                  value?.value === v ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-slate-700 ring-slate-200 hover:bg-brand-50",
                )}
              >
                {v}
              </button>
            ))}
          </div>
          {(q.scaleMinLabel || q.scaleMaxLabel) && (
            <div className="mt-2 flex max-w-lg justify-between text-xs text-slate-500">
              <span>{min} = {q.scaleMinLabel}</span>
              <span>{max} = {q.scaleMaxLabel}</span>
            </div>
          )}
        </div>
      );
    }

    case "TEXT":
      return (
        <div>
          <textarea
            value={value?.text ?? ""}
            onChange={(e) => onChange({ text: e.target.value })}
            maxLength={q.maxLength ?? 1000}
            rows={4}
            placeholder="Vaš odgovor..."
            className="block w-full rounded-xl border-0 px-3.5 py-2.5 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
          <p className="mt-1 text-right text-xs text-slate-400">
            {(value?.text ?? "").length}/{q.maxLength ?? 1000}
          </p>
        </div>
      );
  }
}
