"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  RiAddLine,
  RiArrowDownLine,
  RiArrowLeftLine,
  RiArrowRightLine,
  RiArrowUpLine,
  RiCheckLine,
  RiDeleteBin6Line,
  RiFileCopyLine,
  RiSaveLine,
} from "@remixicon/react";
import { ApiError, api } from "@/lib/api-client";
import { pollInputSchema } from "@/lib/validation";
import type { PollDetailDto, QuestionType } from "@/shared/types";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, ErrorBox, Input, Select, Switch, Textarea, cn } from "@/components/ui";
import { ACCESS_LABEL, QUESTION_TYPE_LABEL, TYPE_LABEL, VISIBILITY_LABEL, formatDateTime, toLocalInput } from "@/lib/format";

/* ---------------------------- stanje forme ---------------------------- */

type OptionForm = { key: string; text: string };
type QuestionForm = {
  key: string;
  type: QuestionType;
  text: string;
  description: string;
  isRequired: boolean;
  minChoices: number | "";
  maxChoices: number | "";
  scaleMin: number;
  scaleMax: number;
  scaleMinLabel: string;
  scaleMaxLabel: string;
  options: OptionForm[];
};
type PollForm = {
  title: string;
  description: string;
  type: "ELECTION" | "SURVEY";
  accessMode: "PUBLIC" | "RESTRICTED";
  isAnonymous: boolean;
  resultsVisibility: "LIVE" | "AFTER_VOTE" | "AFTER_CLOSE";
  startsAt: string; // vrednost za datetime-local
  endsAt: string;
  questions: QuestionForm[];
};

const key = () => Math.random().toString(36).slice(2, 10);

function newQuestion(type: QuestionType = "SINGLE_CHOICE", texts?: string[]): QuestionForm {
  const needsOptions = type === "SINGLE_CHOICE" || type === "MULTIPLE_CHOICE" || type === "RANKING";
  return {
    key: key(),
    type,
    text: "",
    description: "",
    isRequired: true,
    minChoices: "",
    maxChoices: "",
    scaleMin: 1,
    scaleMax: 5,
    scaleMinLabel: "",
    scaleMaxLabel: "",
    options: needsOptions ? (texts ?? ["", ""]).map((t) => ({ key: key(), text: t })) : [],
  };
}

function fromPoll(p: PollDetailDto): PollForm {
  return {
    title: p.title,
    description: p.description ?? "",
    type: p.type,
    accessMode: p.accessMode,
    isAnonymous: p.isAnonymous,
    resultsVisibility: p.resultsVisibility,
    startsAt: toLocalInput(p.startsAt),
    endsAt: toLocalInput(p.endsAt),
    questions: p.questions.map((q) => ({
      key: key(),
      type: q.type,
      text: q.text,
      description: q.description ?? "",
      isRequired: q.isRequired,
      minChoices: q.minChoices ?? "",
      maxChoices: q.maxChoices ?? "",
      scaleMin: q.scaleMin ?? 1,
      scaleMax: q.scaleMax ?? 5,
      scaleMinLabel: q.scaleMinLabel ?? "",
      scaleMaxLabel: q.scaleMaxLabel ?? "",
      options: q.options.map((o) => ({ key: key(), text: o.text })),
    })),
  };
}

function emptyPoll(): PollForm {
  const start = new Date(Date.now() + 10 * 60 * 1000);
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    title: "",
    description: "",
    type: "SURVEY",
    accessMode: "PUBLIC",
    isAnonymous: true,
    resultsVisibility: "LIVE",
    startsAt: toLocalInput(start),
    endsAt: toLocalInput(end),
    questions: [newQuestion()],
  };
}

/** Pretvara stanje forme u telo zahteva koje očekuje API (pollInputSchema). */
function toPayload(f: PollForm) {
  return {
    title: f.title,
    description: f.description || null,
    type: f.type,
    accessMode: f.accessMode,
    isAnonymous: f.isAnonymous,
    resultsVisibility: f.resultsVisibility,
    startsAt: f.startsAt ? new Date(f.startsAt).toISOString() : "",
    endsAt: f.endsAt ? new Date(f.endsAt).toISOString() : "",
    questions: f.questions.map((q) => ({
      type: q.type,
      text: q.text,
      description: q.description || null,
      isRequired: q.isRequired,
      minChoices: q.type === "MULTIPLE_CHOICE" && q.minChoices !== "" ? Number(q.minChoices) : null,
      maxChoices: q.type === "MULTIPLE_CHOICE" && q.maxChoices !== "" ? Number(q.maxChoices) : null,
      scaleMin: q.type === "RATING" ? q.scaleMin : null,
      scaleMax: q.type === "RATING" ? q.scaleMax : null,
      scaleMinLabel: q.type === "RATING" ? q.scaleMinLabel || null : null,
      scaleMaxLabel: q.type === "RATING" ? q.scaleMaxLabel || null : null,
      options: q.options.map((o) => ({ text: o.text })),
    })),
  };
}

const STEPS = ["Osnovno", "Pitanja", "Pravila i vreme", "Pregled"];

/**
 * Editor ankete u 4 koraka. Koristi se i za kreiranje (POST /api/polls)
 * i za izmenu nacrta (PUT /api/polls/:id).
 */
export function PollEditor({ initial }: { initial?: PollDetailDto }) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<PollForm>(() => (initial ? fromPoll(initial) : emptyPoll()));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof PollForm>(k: K, v: PollForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setQ = (i: number, patch: Partial<QuestionForm>) =>
    setForm((f) => ({ ...f, questions: f.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) }));
  const moveQ = (i: number, dir: -1 | 1) =>
    setForm((f) => {
      const qs = [...f.questions];
      const [q] = qs.splice(i, 1);
      qs.splice(i + dir, 0, q);
      return { ...f, questions: qs };
    });

  /** Validacija istom Zod šemom kao na serveru; greške se mapiraju po putanji (npr. "questions.0.options"). */
  function validate(): Record<string, string> {
    const parsed = pollInputSchema.safeParse(toPayload(form));
    if (parsed.success) return {};
    const errs: Record<string, string> = {};
    for (const issue of parsed.error.issues) errs[issue.path.join(".")] ??= issue.message;
    return errs;
  }

  const stepHasErrors = (errs: Record<string, string>, s: number) => {
    const keys = Object.keys(errs);
    if (s === 0) return keys.some((k) => k === "title" || k === "description" || k === "type");
    if (s === 1) return keys.some((k) => k.startsWith("questions"));
    if (s === 2) return keys.some((k) => k === "startsAt" || k === "endsAt");
    return false;
  };

  function next() {
    const errs = validate();
    setErrors(errs);
    if (stepHasErrors(errs, step)) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  async function save() {
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) {
      const firstBad = [0, 1, 2].find((s) => stepHasErrors(errs, s));
      if (firstBad !== undefined) setStep(firstBad);
      setFormError("Proverite označena polja.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = toPayload(form);
      const res = initial
        ? await api.put<{ id: string }>(`/api/polls/${initial.id}`, payload)
        : await api.post<{ id: string }>("/api/polls", payload);
      toast(initial ? "Izmene su sačuvane." : "Anketa je sačuvana kao nacrt.");
      router.push(`/organizator/ankete/${res.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details) setErrors(err.details);
        setFormError(err.message);
      } else setFormError("Čuvanje nije uspelo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      {/* indikator koraka */}
      <ol className="mb-8 grid grid-cols-4 gap-2">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => (i < step ? setStep(i) : undefined)}
              className={cn("w-full text-left", i < step && "cursor-pointer")}
            >
              <div className={cn("h-1.5 rounded-full", i <= step ? "bg-brand-600" : "bg-slate-200")} />
              <p className={cn("mt-2 text-xs font-medium sm:text-sm", i === step ? "text-brand-700" : "text-slate-500")}>
                <span className="hidden sm:inline">{i + 1}. </span>
                {label}
              </p>
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <Card className="space-y-5 p-6">
          <Input label="Naslov" value={form.title} onChange={(e) => set("title", e.target.value)} error={errors.title} placeholder="npr. Izbor predsednika studentskog parlamenta" />
          <Textarea label="Opis (opciono)" value={form.description} onChange={(e) => set("description", e.target.value)} error={errors.description} rows={4} placeholder="Šta se glasa, za koga je anketa, napomene..." />
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Vrsta</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["SURVEY", "ELECTION"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => set("type", t)}
                  className={cn(
                    "rounded-xl p-4 text-left ring-1 transition-colors",
                    form.type === t ? "bg-brand-50 ring-2 ring-brand-500" : "ring-slate-200 hover:bg-slate-50",
                  )}
                >
                  <p className="font-semibold text-slate-900">{TYPE_LABEL[t]}</p>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {t === "SURVEY" ? "Prikupljanje mišljenja, više pitanja različitih tipova." : "Formalno odlučivanje: izbori, usvajanje predloga."}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </Card>
      )}

      {step === 1 && (
        <div className="space-y-4">
          {errors.questions && <ErrorBox message={errors.questions} />}
          {form.questions.map((q, i) => (
            <QuestionEditor
              key={q.key}
              q={q}
              index={i}
              total={form.questions.length}
              errors={errors}
              onChange={(patch) => setQ(i, patch)}
              onMove={(dir) => moveQ(i, dir)}
              onDuplicate={() =>
                setForm((f) => {
                  const qs = [...f.questions];
                  qs.splice(i + 1, 0, { ...q, key: key(), options: q.options.map((o) => ({ ...o, key: key() })) });
                  return { ...f, questions: qs };
                })
              }
              onRemove={() => setForm((f) => ({ ...f, questions: f.questions.filter((_, j) => j !== i) }))}
            />
          ))}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => set("questions", [...form.questions, newQuestion()])}>
              <RiAddLine className="size-4" /> Dodaj pitanje
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                const q = newQuestion("SINGLE_CHOICE", ["Za", "Protiv", "Uzdržan"]);
                q.text = "Da li podržavate predlog?";
                set("questions", [...form.questions, q]);
              }}
            >
              <RiAddLine className="size-4" /> Šablon: Za / Protiv / Uzdržan
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <Card className="space-y-6 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input type="datetime-local" label="Početak glasanja" value={form.startsAt} onChange={(e) => set("startsAt", e.target.value)} error={errors.startsAt} />
            <Input type="datetime-local" label="Kraj glasanja" value={form.endsAt} onChange={(e) => set("endsAt", e.target.value)} error={errors.endsAt} />
          </div>
          <p className="-mt-3 text-xs text-slate-500">
            Glasanje se automatski otvara i zatvara u zadato vreme. Ako je početak u prošlosti, anketa počinje odmah po objavi.
          </p>

          <Select label="Ko sme da glasa" value={form.accessMode} onChange={(e) => set("accessMode", e.target.value as PollForm["accessMode"])}>
            <option value="PUBLIC">Javna: svi prijavljeni korisnici</option>
            <option value="RESTRICTED">Ograničena: samo pozvani korisnici i grupe</option>
          </Select>
          {form.accessMode === "RESTRICTED" && (
            <p className="-mt-4 text-xs text-slate-500">Pozivnice dodajete na stranici ankete, posle čuvanja nacrta.</p>
          )}

          <Select label="Kada su rezultati vidljivi učesnicima" value={form.resultsVisibility} onChange={(e) => set("resultsVisibility", e.target.value as PollForm["resultsVisibility"])}>
            <option value="LIVE">Uvek, uživo dok traje glasanje</option>
            <option value="AFTER_VOTE">Tek kada korisnik glasa</option>
            <option value="AFTER_CLOSE">Tek po završetku glasanja</option>
          </Select>

          <Switch
            checked={form.isAnonymous}
            onChange={(v) => set("isAnonymous", v)}
            label="Anonimno (tajno) glasanje"
            description={
              form.isAnonymous
                ? "Sistem beleži samo DA je korisnik glasao. Niko, ni vi ni administrator, ne može videti KAKO je glasao."
                : "Poimenično: videćete odgovore svakog učesnika uz njegovo ime."
            }
          />
        </Card>
      )}

      {step === 3 && (
        <Card className="p-6">
          <h2 className="text-xl font-bold text-slate-900">{form.title || "(bez naslova)"}</h2>
          {form.description && <p className="mt-2 whitespace-pre-line text-slate-600">{form.description}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge color="brand">{TYPE_LABEL[form.type]}</Badge>
            <Badge>{ACCESS_LABEL[form.accessMode]}</Badge>
            <Badge>{form.isAnonymous ? "Anonimno" : "Poimenično"}</Badge>
            <Badge>Rezultati: {VISIBILITY_LABEL[form.resultsVisibility]}</Badge>
          </div>
          <p className="mt-3 text-sm text-slate-500">
            {form.startsAt && formatDateTime(new Date(form.startsAt))} → {form.endsAt && formatDateTime(new Date(form.endsAt))}
          </p>
          <ol className="mt-6 space-y-4">
            {form.questions.map((q, i) => (
              <li key={q.key} className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {i + 1}. {QUESTION_TYPE_LABEL[q.type]} {!q.isRequired && "· neobavezno"}
                </p>
                <p className="mt-1 font-medium text-slate-900">{q.text}</p>
                {q.options.length > 0 && (
                  <ul className="mt-2 list-inside list-disc text-sm text-slate-600">
                    {q.options.map((o) => <li key={o.key}>{o.text}</li>)}
                  </ul>
                )}
                {q.type === "RATING" && <p className="mt-1 text-sm text-slate-600">Skala {q.scaleMin}–{q.scaleMax}</p>}
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200">
            Anketa se čuva kao <strong>nacrt</strong>. Na sledećem ekranu možete dodati pozvane korisnike i objaviti je.
            Posle objave pitanja se više ne mogu menjati.
          </p>
        </Card>
      )}

      {formError && <div className="mt-4"><ErrorBox message={formError} /></div>}

      <div className="mt-6 flex items-center justify-between">
        <Button variant="ghost" onClick={() => (step === 0 ? router.back() : setStep(step - 1))}>
          <RiArrowLeftLine className="size-4" /> {step === 0 ? "Otkaži" : "Nazad"}
        </Button>
        <div className="flex gap-2">
          {step < 3 && initial && (
            <Button variant="outline" onClick={save} loading={saving}>
              <RiSaveLine className="size-4" /> Sačuvaj
            </Button>
          )}
          {step < 3 ? (
            <Button onClick={next}>
              Dalje <RiArrowRightLine className="size-4" />
            </Button>
          ) : (
            <Button onClick={save} loading={saving}>
              <RiCheckLine className="size-4" /> {initial ? "Sačuvaj izmene" : "Sačuvaj nacrt"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------- editor jednog pitanja ---------------------------- */

function QuestionEditor({
  q,
  index,
  total,
  errors,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
}: {
  q: QuestionForm;
  index: number;
  total: number;
  errors: Record<string, string>;
  onChange: (patch: Partial<QuestionForm>) => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const prefix = `questions.${index}`;
  const hasOptions = q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE" || q.type === "RANKING";

  function changeType(type: QuestionType) {
    const needs = type === "SINGLE_CHOICE" || type === "MULTIPLE_CHOICE" || type === "RANKING";
    onChange({
      type,
      options: needs ? (q.options.length >= 2 ? q.options : [{ key: key(), text: "" }, { key: key(), text: "" }]) : [],
    });
  }

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-500">Pitanje {index + 1}</span>
        <div className="flex items-center gap-1">
          <IconBtn label="Pomeri gore" disabled={index === 0} onClick={() => onMove(-1)}><RiArrowUpLine className="size-4" /></IconBtn>
          <IconBtn label="Pomeri dole" disabled={index === total - 1} onClick={() => onMove(1)}><RiArrowDownLine className="size-4" /></IconBtn>
          <IconBtn label="Dupliraj" onClick={onDuplicate}><RiFileCopyLine className="size-4" /></IconBtn>
          <IconBtn label="Obriši" disabled={total === 1} onClick={onRemove} danger><RiDeleteBin6Line className="size-4" /></IconBtn>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
        <Input label="Tekst pitanja" value={q.text} onChange={(e) => onChange({ text: e.target.value })} error={errors[`${prefix}.text`]} />
        <Select label="Tip" value={q.type} onChange={(e) => changeType(e.target.value as QuestionType)}>
          {(Object.keys(QUESTION_TYPE_LABEL) as QuestionType[]).map((t) => (
            <option key={t} value={t}>{QUESTION_TYPE_LABEL[t]}</option>
          ))}
        </Select>
      </div>
      <div className="mt-4">
        <Input label="Dodatno objašnjenje (opciono)" value={q.description} onChange={(e) => onChange({ description: e.target.value })} />
      </div>

      {hasOptions && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium text-slate-700">Opcije</p>
          {q.options.map((o, oi) => (
            <div key={o.key} className="flex items-center gap-2">
              <span className="w-6 text-center text-sm text-slate-400">{oi + 1}.</span>
              <input
                value={o.text}
                onChange={(e) => onChange({ options: q.options.map((x, j) => (j === oi ? { ...x, text: e.target.value } : x)) })}
                placeholder={`Opcija ${oi + 1}`}
                aria-label={`Opcija ${oi + 1}`}
                className={cn(
                  "block w-full rounded-xl border-0 px-3.5 py-2 text-sm ring-1 ring-inset focus:ring-2 focus:ring-brand-500 focus:outline-none",
                  errors[`${prefix}.options.${oi}.text`] ? "ring-rose-400" : "ring-slate-300",
                )}
              />
              <IconBtn label="Ukloni opciju" disabled={q.options.length <= 2} onClick={() => onChange({ options: q.options.filter((_, j) => j !== oi) })} danger>
                <RiDeleteBin6Line className="size-4" />
              </IconBtn>
            </div>
          ))}
          {(errors[`${prefix}.options`] || q.options.some((_, oi) => errors[`${prefix}.options.${oi}.text`])) && (
            <p className="text-sm text-rose-600">{errors[`${prefix}.options`] ?? "Opcije ne mogu biti prazne."}</p>
          )}
          <Button variant="ghost" size="sm" onClick={() => onChange({ options: [...q.options, { key: key(), text: "" }] })}>
            <RiAddLine className="size-4" /> Dodaj opciju
          </Button>
        </div>
      )}

      {q.type === "MULTIPLE_CHOICE" && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Input type="number" min={0} label="Najmanje izbora" value={q.minChoices} onChange={(e) => onChange({ minChoices: e.target.value === "" ? "" : Number(e.target.value) })} error={errors[`${prefix}.minChoices`]} hint="Prazno = 1 za obavezna pitanja" />
          <Input type="number" min={1} label="Najviše izbora" value={q.maxChoices} onChange={(e) => onChange({ maxChoices: e.target.value === "" ? "" : Number(e.target.value) })} error={errors[`${prefix}.maxChoices`]} hint="Prazno = sve opcije" />
        </div>
      )}

      {q.type === "RATING" && (
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <Input type="number" min={0} max={9} label="Od" value={q.scaleMin} onChange={(e) => onChange({ scaleMin: Number(e.target.value) })} />
          <Input type="number" min={1} max={10} label="Do" value={q.scaleMax} onChange={(e) => onChange({ scaleMax: Number(e.target.value) })} error={errors[`${prefix}.scaleMax`]} />
          <Input label="Oznaka minimuma" value={q.scaleMinLabel} onChange={(e) => onChange({ scaleMinLabel: e.target.value })} placeholder="npr. Nimalo" />
          <Input label="Oznaka maksimuma" value={q.scaleMaxLabel} onChange={(e) => onChange({ scaleMaxLabel: e.target.value })} placeholder="npr. Veoma" />
        </div>
      )}

      {q.type === "RANKING" && <p className="mt-3 text-xs text-slate-500">Učesnici će poređati sve opcije; rezultat se računa Borda bodovanjem.</p>}
      {q.type === "TEXT" && <p className="mt-3 text-xs text-slate-500">Učesnici upisuju slobodan odgovor (do 1000 znakova).</p>}

      <label className="mt-4 inline-flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={q.isRequired} onChange={(e) => onChange({ isRequired: e.target.checked })} className="size-4 rounded accent-brand-600" />
        Obavezno pitanje
      </label>
    </Card>
  );
}

function IconBtn({ children, label, onClick, disabled, danger }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn("rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30", danger ? "hover:text-rose-600" : "hover:text-slate-700")}
    >
      {children}
    </button>
  );
}
