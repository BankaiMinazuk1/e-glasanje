"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  RiArrowLeftLine,
  RiDeleteBin6Line,
  RiDownload2Line,
  RiEditLine,
  RiExternalLinkLine,
  RiEyeOffLine,
  RiFileCopyLine,
  RiGroupLine,
  RiRocketLine,
  RiStopCircleLine,
  RiUserAddLine,
} from "@remixicon/react";
import { ApiError, api } from "@/lib/api-client";
import type { GroupDto, InviteDto, ParticipantDto, PollDetailDto, UserSummaryDto } from "@/shared/types";
import { usePollStream } from "@/hooks/usePollStream";
import { useDebounce } from "@/hooks/useDebounce";
import { RequireRole } from "@/components/RequireRole";
import { useToast } from "@/components/providers/ToastProvider";
import { Countdown, StatusBadge } from "@/components/polls/PollBits";
import { ResultsView } from "@/components/results/ResultsView";
import { Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, PageLoader, Select, StatCard, Tabs, buttonClass } from "@/components/ui";
import { ACCESS_LABEL, TYPE_LABEL, VISIBILITY_LABEL, formatDateTime, pluralGlas } from "@/lib/format";

type Tab = "results" | "access" | "participants";
type Confirm = null | "publish" | "close" | "delete";

/** Upravljanje anketom (organizator vlasnik ili admin). */
function ManageContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [poll, setPoll] = useState<PollDetailDto | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState<Tab>("results");
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [busy, setBusy] = useState(false);
  const [streamVersion, setStreamVersion] = useState(0);

  const load = useCallback(async () => {
    try {
      const p = await api.get<PollDetailDto>(`/api/polls/${id}`);
      if (!p.permissions.canManage) return setNotFound(true);
      setPoll(p);
    } catch {
      setNotFound(true);
    }
  }, [id]);

  useEffect(() => {
    api
      .get<PollDetailDto>(`/api/polls/${id}`)
      .then((p) => (p.permissions.canManage ? setPoll(p) : setNotFound(true)))
      .catch(() => setNotFound(true));
  }, [id]);

  const isPublished = !!poll && poll.status !== "DRAFT";
  const { results, connected } = usePollStream(id, isPublished, streamVersion, (status) => {
    if (poll && status !== poll.status) void load();
  });

  async function runAction(action: Confirm) {
    if (!action || !poll) return;
    setBusy(true);
    try {
      if (action === "publish") {
        const r = await api.post<{ status: string }>(`/api/polls/${id}/publish`);
        toast(r.status === "ACTIVE" ? "Anketa je objavljena i glasanje je počelo." : "Anketa je objavljena i zakazana.");
        setStreamVersion((v) => v + 1);
      } else if (action === "close") {
        await api.post(`/api/polls/${id}/close`);
        toast("Glasanje je zatvoreno.");
      } else if (action === "delete") {
        const r = await api.delete<{ archived?: boolean }>(`/api/polls/${id}`);
        toast(r.archived ? "Anketa ima glasove, pa je arhivirana." : "Anketa je obrisana.");
        router.push("/organizator");
        return;
      }
      setConfirm(null);
      await load();
    } catch (e) {
      toast((e as Error).message, "error");
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  }

  async function duplicate() {
    try {
      const r = await api.post<{ id: string }>(`/api/polls/${id}/duplicate`);
      toast("Napravljena je kopija ankete (nacrt).");
      router.push(`/organizator/ankete/${r.id}`);
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState title="Anketa nije pronađena" description="Anketa ne postoji ili nemate pravo da njome upravljate." />
      </div>
    );
  }
  if (!poll) return <PageLoader />;

  const canClose = poll.status === "ACTIVE" || poll.status === "SCHEDULED";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link href="/organizator" className="mb-6 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <RiArrowLeftLine className="size-4" /> Moje ankete
      </Link>

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap gap-2">
            <StatusBadge status={poll.status} />
            <Badge color={poll.type === "ELECTION" ? "violet" : "brand"}>{TYPE_LABEL[poll.type]}</Badge>
            <Badge>{ACCESS_LABEL[poll.accessMode]}</Badge>
            {poll.isAnonymous ? <Badge><RiEyeOffLine className="size-3" /> Anonimno</Badge> : <Badge color="amber">Poimenično</Badge>}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{poll.title}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {formatDateTime(poll.startsAt)} → {formatDateTime(poll.endsAt)} · rezultati: {VISIBILITY_LABEL[poll.resultsVisibility].toLowerCase()}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {poll.status === "DRAFT" && (
            <>
              <Link href={`/organizator/ankete/${poll.id}/izmena`} className={buttonClass("outline")}>
                <RiEditLine className="size-4" /> Izmeni
              </Link>
              <Button onClick={() => setConfirm("publish")}><RiRocketLine className="size-4" /> Objavi</Button>
            </>
          )}
          {canClose && (
            <Button variant="outline" onClick={() => setConfirm("close")}><RiStopCircleLine className="size-4" /> Zatvori glasanje</Button>
          )}
          {isPublished && (
            <>
              <a href={`/api/polls/${poll.id}/results/export`} className={buttonClass("outline")}>
                <RiDownload2Line className="size-4" /> CSV
              </a>
              <Link href={`/ankete/${poll.id}`} className={buttonClass("outline")}>
                <RiExternalLinkLine className="size-4" /> Javna stranica
              </Link>
            </>
          )}
          <Button variant="outline" onClick={duplicate}><RiFileCopyLine className="size-4" /> Kopija</Button>
          <Button variant="ghost" onClick={() => setConfirm("delete")} className="text-rose-600 hover:bg-rose-50 hover:text-rose-700">
            <RiDeleteBin6Line className="size-4" />
          </Button>
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Glasova" value={results?.totalVotes ?? poll.voteCount} />
        <StatCard
          label={results?.eligibleCount != null ? "Izlaznost" : "Pitanja"}
          value={results?.eligibleCount != null ? `${results.turnoutPercent ?? 0}%` : poll.questionCount}
          hint={results?.eligibleCount != null ? `od ${results.eligibleCount} sa pravom glasa` : undefined}
        />
        <StatCard
          label={poll.status === "SCHEDULED" ? "Počinje za" : poll.status === "ACTIVE" ? "Do kraja" : "Status"}
          value={
            poll.status === "SCHEDULED" ? <Countdown target={poll.startsAt} /> : poll.status === "ACTIVE" ? <Countdown target={poll.endsAt} /> : poll.status === "DRAFT" ? "Nacrt" : "Završena"
          }
        />
      </div>

      <div className="mb-6">
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "results", label: "Rezultati" },
            { value: "access", label: "Pristup i pozivi" },
            { value: "participants", label: "Učesnici" },
          ]}
        />
      </div>

      {tab === "results" &&
        (!isPublished ? (
          <EmptyState icon={<RiRocketLine className="size-10" />} title="Anketa još nije objavljena" description="Rezultati će se pojaviti ovde čim objavite anketu i počnu da stižu glasovi." />
        ) : results ? (
          <ResultsView results={results} live={connected && poll.status === "ACTIVE"} />
        ) : (
          <PageLoader />
        ))}

      {tab === "access" && <InvitesPanel poll={poll} />}
      {tab === "participants" && <ParticipantsPanel poll={poll} version={results?.totalVotes ?? 0} />}

      <ConfirmDialog
        open={confirm === "publish"}
        title="Objava ankete"
        message="Posle objave pitanja se više ne mogu menjati. Glasanje počinje u zadato vreme."
        confirmLabel="Objavi"
        loading={busy}
        onConfirm={() => runAction("publish")}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "close"}
        title="Zatvaranje glasanja"
        message="Glasanje će odmah biti zatvoreno i niko više neće moći da glasa. Ova radnja se ne može poništiti."
        confirmLabel="Zatvori"
        danger
        loading={busy}
        onConfirm={() => runAction("close")}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "delete"}
        title="Brisanje ankete"
        message={poll.voteCount > 0 ? "Anketa ima glasove, pa će biti arhivirana (rezultati se čuvaju)." : "Anketa će biti trajno obrisana."}
        confirmLabel="Obriši"
        danger
        loading={busy}
        onConfirm={() => runAction("delete")}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}

/* ------------------------------ pozivi ------------------------------ */

function InvitesPanel({ poll }: { poll: PollDetailDto }) {
  const toast = useToast();
  const [invites, setInvites] = useState<InviteDto[] | null>(null);
  const [groups, setGroups] = useState<GroupDto[]>([]);
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState<UserSummaryDto[]>([]);
  const [groupId, setGroupId] = useState("");
  const debouncedQ = useDebounce(q, 250);
  const closed = poll.status === "CLOSED" || poll.status === "ARCHIVED";
  const canRemove = poll.status === "DRAFT" || poll.status === "SCHEDULED";

  const load = useCallback(() => {
    api.get<{ items: InviteDto[] }>(`/api/polls/${poll.id}/invites`).then((d) => setInvites(d.items));
  }, [poll.id]);

  useEffect(() => {
    load();
    api.get<{ items: GroupDto[] }>("/api/groups").then((d) => setGroups(d.items)).catch(() => {});
  }, [load]);

  // predlozi korisnika dok organizator kuca (bar 2 znaka)
  const searchActive = debouncedQ.trim().length >= 2 && q.trim().length >= 2;
  useEffect(() => {
    if (debouncedQ.trim().length < 2) return;
    api.get<{ items: UserSummaryDto[] }>(`/api/users/search?q=${encodeURIComponent(debouncedQ)}`).then((d) => setSuggestions(d.items)).catch(() => {});
  }, [debouncedQ]);
  const shownSuggestions = searchActive ? suggestions : [];

  async function add(body: { email?: string; groupId?: string }) {
    try {
      await api.post(`/api/polls/${poll.id}/invites`, body);
      toast("Poziv je dodat.");
      setQ("");
      setGroupId("");
      load();
    } catch (e) {
      toast((e as ApiError).message, "error");
    }
  }

  async function remove(inviteId: string) {
    try {
      await api.delete(`/api/polls/${poll.id}/invites/${inviteId}`);
      load();
    } catch (e) {
      toast((e as ApiError).message, "error");
    }
  }

  if (poll.accessMode === "PUBLIC") {
    return (
      <EmptyState
        icon={<RiGroupLine className="size-10" />}
        title="Javna anketa"
        description="Svi prijavljeni korisnici mogu da glasaju (svako jednom). Pozivi su potrebni samo kod ograničenih anketa."
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        <Card className="p-5">
          <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-900"><RiUserAddLine className="size-5" /> Pozovi korisnika</h3>
          <div className="relative">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              disabled={closed}
              placeholder="Ime ili email..."
              aria-label="Pretraga korisnika"
              className="block w-full rounded-xl border-0 px-3.5 py-2.5 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
            {shownSuggestions.length > 0 && (
              <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-slate-200">
                {shownSuggestions.map((u) => (
                  <button key={u.id} onClick={() => add({ email: u.email })} className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50">
                    <Avatar firstName={u.firstName} lastName={u.lastName} size="sm" />
                    <span>
                      <span className="block font-medium text-slate-800">{u.firstName} {u.lastName}</span>
                      <span className="block text-xs text-slate-500">{u.email}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-900"><RiGroupLine className="size-5" /> Pozovi grupu</h3>
          <div className="flex gap-2">
            <div className="flex-1">
              <Select value={groupId} onChange={(e) => setGroupId(e.target.value)} disabled={closed} aria-label="Grupa">
                <option value="">Izaberite grupu...</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name} ({g.memberCount})</option>
                ))}
              </Select>
            </div>
            <Button onClick={() => groupId && add({ groupId })} disabled={!groupId || closed}>Dodaj</Button>
          </div>
          <Link href="/organizator/grupe" className="mt-3 inline-block text-xs font-medium text-brand-600 hover:text-brand-700">Upravljanje grupama →</Link>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-900">Pozvani ({invites?.length ?? 0})</h3>
          {!canRemove && <p className="text-xs text-slate-500">Posle početka glasanja pozivi se mogu samo dodavati.</p>}
        </div>
        {!invites ? (
          <PageLoader />
        ) : invites.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Još niko nije pozvan. Ograničena anketa se ne može objaviti bez poziva.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {invites.map((inv) => (
              <li key={inv.id} className="flex items-center justify-between gap-4 px-5 py-3">
                {inv.user ? (
                  <span className="flex items-center gap-3">
                    <Avatar firstName={inv.user.firstName} lastName={inv.user.lastName} size="sm" />
                    <span>
                      <span className="block text-sm font-medium text-slate-800">{inv.user.firstName} {inv.user.lastName}</span>
                      <span className="block text-xs text-slate-500">{inv.user.email}</span>
                    </span>
                  </span>
                ) : (
                  <span className="flex items-center gap-3">
                    <span className="flex size-7 items-center justify-center rounded-full bg-violet-100 text-violet-700"><RiGroupLine className="size-4" /></span>
                    <span>
                      <span className="block text-sm font-medium text-slate-800">{inv.group!.name}</span>
                      <span className="block text-xs text-slate-500">Grupa · {inv.group!.memberCount} članova</span>
                    </span>
                  </span>
                )}
                {canRemove && (
                  <Button variant="ghost" size="sm" onClick={() => remove(inv.id)} className="text-rose-600 hover:bg-rose-50">Ukloni</Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

/* ------------------------------ učesnici ------------------------------ */

type ParticipantsResponse = {
  anonymous: boolean;
  items: ParticipantDto[];
  ballots: { voterId: string | null; answers: { question: string; answer: string[] }[] }[] | null;
};

function ParticipantsPanel({ poll, version }: { poll: PollDetailDto; version: number }) {
  const [data, setData] = useState<ParticipantsResponse | null>(null);

  useEffect(() => {
    api.get<ParticipantsResponse>(`/api/polls/${poll.id}/participants`).then(setData).catch(() => {});
  }, [poll.id, version]);

  if (!data) return <PageLoader />;

  return (
    <div className="space-y-4">
      {data.anonymous && (
        <div className="flex items-start gap-3 rounded-2xl bg-slate-100 p-4 text-sm text-slate-700">
          <RiEyeOffLine className="mt-0.5 size-5 shrink-0" />
          <p>
            <strong>Anonimna anketa.</strong> Vidite samo ko je glasao i kada. Veza između učesnika i njegovog glasa
            ne postoji u bazi podataka, pa je ne može videti ni administrator.
          </p>
        </div>
      )}
      {data.items.length === 0 ? (
        <EmptyState title="Još niko nije glasao" />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {data.items.map((p) => {
              const ballot = data.ballots?.find((b) => b.voterId === p.userId);
              return (
                <li key={p.userId} className="px-5 py-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-3">
                      <Avatar firstName={p.firstName} lastName={p.lastName} size="sm" />
                      <span>
                        <span className="block text-sm font-medium text-slate-800">{p.firstName} {p.lastName}</span>
                        <span className="block text-xs text-slate-500">{p.email}</span>
                      </span>
                    </span>
                    <span className="text-xs text-slate-500">{formatDateTime(p.votedAt)}</span>
                  </div>
                  {ballot && (
                    <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3 text-sm">
                      {ballot.answers.map((a, i) => (
                        <p key={i}>
                          <span className="text-slate-500">{a.question}:</span>{" "}
                          <span className="font-medium text-slate-800">{a.answer.join(", ")}</span>
                        </p>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <p className="text-xs text-slate-400">Ukupno: {pluralGlas(data.items.length)}</p>
    </div>
  );
}

export default function ManagePollPage() {
  return (
    <RequireRole roles={["ORGANIZER", "ADMIN"]}>
      <ManageContent />
    </RequireRole>
  );
}
