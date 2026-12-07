"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  RiArrowLeftLine,
  RiBarChartBoxLine,
  RiCalendarCheckLine,
  RiCalendarLine,
  RiCheckboxCircleFill,
  RiEyeLine,
  RiEyeOffLine,
  RiGroupLine,
  RiLockLine,
  RiSettings3Line,
  RiTimerLine,
} from "@remixicon/react";
import { ApiError, api } from "@/lib/api-client";
import type { PollDetailDto } from "@/shared/types";
import { usePollStream } from "@/hooks/usePollStream";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Countdown, StatusBadge } from "@/components/polls/PollBits";
import { ResultsLocked, ResultsView } from "@/components/results/ResultsView";
import { VoteForm } from "@/components/voting/VoteForm";
import { Badge, Card, EmptyState, LinkButton, PageLoader, Tabs } from "@/components/ui";
import { ACCESS_LABEL, TYPE_LABEL, VISIBILITY_LABEL, formatDateTime, pluralGlas } from "@/lib/format";

type Tab = "vote" | "results";

/** Stranica ankete: informacije, glasanje i rezultati uživo. */
export default function PollPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const toast = useToast();
  const [poll, setPoll] = useState<PollDetailDto | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  const [tab, setTab] = useState<Tab>("vote");
  const [streamVersion, setStreamVersion] = useState(0);

  const load = useCallback(async () => {
    try {
      const data = await api.get<PollDetailDto>(`/api/polls/${id}`);
      setPoll(data);
      return data;
    } catch (e) {
      const err = e as ApiError;
      setError({ status: err.status, message: err.message });
      return null;
    }
  }, [id]);

  // učitavanje ankete; ponavlja se kad se promeni korisnik (prijava/odjava menja prava)
  useEffect(() => {
    api
      .get<PollDetailDto>(`/api/polls/${id}`)
      .then((d) => {
        setPoll(d);
        if ((!d.permissions.canVote || d.status !== "ACTIVE") && d.permissions.canSeeResults) setTab("results");
      })
      .catch((e: ApiError) => setError({ status: e.status, message: e.message }));
  }, [id, user?.id]);

  // kad server javi promenu statusa (otvaranje ili zatvaranje), osvežavamo prava i prikaz
  const { results, connected } = usePollStream(id, !!poll, streamVersion, (status) => {
    if (!poll || status === poll.status) return;
    void load();
    setStreamVersion((v) => v + 1);
    if (status === "CLOSED") toast("Glasanje je upravo završeno.", "info");
    if (status === "ACTIVE") toast("Glasanje je počelo!", "info");
  });

  async function handleVoted() {
    toast("Vaš glas je uspešno zabeležen. Hvala!");
    const d = await load();
    setStreamVersion((v) => v + 1); // ponovo otvaramo stream da server proveri pravo na rezultate
    if (d?.permissions.canSeeResults) setTab("results");
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={<RiLockLine className="size-10" />}
          title={error.status === 404 ? "Anketa nije pronađena" : "Greška"}
          description={error.status === 404 ? "Anketa ne postoji ili nemate pravo pristupa." : error.message}
          action={<LinkButton href="/ankete">Nazad na ankete</LinkButton>}
        />
      </div>
    );
  }
  if (!poll) return <PageLoader />;

  const p = poll.permissions;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link href="/ankete" className="mb-6 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <RiArrowLeftLine className="size-4" /> Sve ankete
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          {/* zaglavlje */}
          <div className="mb-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <StatusBadge status={poll.status} />
              <Badge color={poll.type === "ELECTION" ? "violet" : "brand"}>{TYPE_LABEL[poll.type]}</Badge>
              {poll.isAnonymous ? (
                <Badge color="slate"><RiEyeOffLine className="size-3" /> Anonimno</Badge>
              ) : (
                <Badge color="amber"><RiEyeLine className="size-3" /> Poimenično</Badge>
              )}
              {poll.accessMode === "RESTRICTED" && <Badge color="amber"><RiLockLine className="size-3" /> Samo pozvani</Badge>}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{poll.title}</h1>
            {poll.description && <p className="mt-3 whitespace-pre-line text-slate-600">{poll.description}</p>}
          </div>

          {p.canSeeResults || p.canVote || p.hasVoted ? (
            <div className="mb-6">
              <Tabs<Tab>
                value={tab}
                onChange={setTab}
                tabs={[
                  { value: "vote", label: p.hasVoted ? "Moj glas" : "Glasanje" },
                  { value: "results", label: "Rezultati" },
                ]}
              />
            </div>
          ) : null}

          {tab === "vote" ? (
            p.canVote ? (
              <VoteForm poll={poll} onVoted={handleVoted} />
            ) : p.hasVoted ? (
              <Card className="p-8 text-center">
                <RiCheckboxCircleFill className="mx-auto size-12 text-emerald-500" />
                <h2 className="mt-3 text-lg font-semibold text-slate-900">Glasali ste u ovoj anketi</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {poll.isAnonymous
                    ? "Vaš glas je zabeležen anonimno. Ni organizator ne može da vidi kako ste glasali."
                    : "Vaš glas je zabeležen."}
                </p>
                {p.canSeeResults && (
                  <button onClick={() => setTab("results")} className="mt-4 text-sm font-medium text-brand-600 hover:text-brand-700">
                    Pogledajte rezultate →
                  </button>
                )}
              </Card>
            ) : (
              <Card className="p-8 text-center">
                <RiTimerLine className="mx-auto size-10 text-slate-400" />
                <h2 className="mt-3 text-lg font-semibold text-slate-900">{p.voteBlockedReason}</h2>
                {poll.status === "SCHEDULED" && (
                  <p className="mt-2 text-sm text-slate-500">
                    <Countdown target={poll.startsAt} prefix="Počinje za" />
                  </p>
                )}
                {!user && (
                  <div className="mt-5 flex justify-center gap-2">
                    <LinkButton href={`/prijava?next=/ankete/${poll.id}`}>Prijava</LinkButton>
                    <LinkButton href="/registracija" variant="outline">Registracija</LinkButton>
                  </div>
                )}
                {p.canSeeResults && (
                  <button onClick={() => setTab("results")} className="mt-4 text-sm font-medium text-brand-600 hover:text-brand-700">
                    Pogledajte rezultate →
                  </button>
                )}
              </Card>
            )
          ) : p.canSeeResults ? (
            results ? (
              <ResultsView results={results} live={connected && poll.status === "ACTIVE"} />
            ) : (
              <PageLoader />
            )
          ) : (
            <ResultsLocked
              message={
                poll.resultsVisibility === "AFTER_VOTE"
                  ? "Rezultati su vidljivi nakon što glasate."
                  : "Rezultati će biti objavljeni kada se glasanje završi."
              }
            />
          )}
        </div>

        {/* bočna kartica sa informacijama */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {poll.status === "ACTIVE" && (
            <Card className="bg-gradient-to-br from-brand-600 to-violet-600 p-5 text-white ring-0">
              <p className="text-sm text-white/80">Do kraja glasanja</p>
              <p className="mt-1 text-2xl font-bold">
                <Countdown target={poll.endsAt} />
              </p>
            </Card>
          )}
          <Card className="divide-y divide-slate-100">
            <InfoRow icon={<RiCalendarLine className="size-4" />} label="Početak" value={formatDateTime(poll.startsAt)} />
            <InfoRow icon={<RiCalendarCheckLine className="size-4" />} label="Kraj" value={formatDateTime(poll.endsAt)} />
            <InfoRow icon={<RiGroupLine className="size-4" />} label="Glasalo" value={pluralGlas(poll.voteCount)} />
            <InfoRow icon={<RiLockLine className="size-4" />} label="Pristup" value={ACCESS_LABEL[poll.accessMode]} />
            <InfoRow icon={<RiBarChartBoxLine className="size-4" />} label="Rezultati" value={VISIBILITY_LABEL[poll.resultsVisibility]} />
            <InfoRow
              icon={<RiSettings3Line className="size-4" />}
              label="Organizator"
              value={`${poll.owner.firstName} ${poll.owner.lastName}`}
            />
          </Card>
          {p.canManage && (
            <LinkButton href={`/organizator/ankete/${poll.id}`} variant="outline" className="w-full">
              <RiSettings3Line className="size-4" /> Upravljanje anketom
            </LinkButton>
          )}
        </aside>
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
      <span className="flex items-center gap-2 text-slate-500">
        {icon}
        {label}
      </span>
      <span className="text-right font-medium text-slate-800">{value}</span>
    </div>
  );
}
