"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  RiCheckboxCircleLine,
  RiEyeOffLine,
  RiGroupLine,
  RiLockLine,
  RiQuestionLine,
  RiTimeLine,
  RiUserLine,
} from "@remixicon/react";
import type { PollStatus, PollSummaryDto } from "@/shared/types";
import { Badge, Card } from "@/components/ui";
import { STATUS_LABEL, TYPE_LABEL, formatDateTime, formatRelative, pluralGlas } from "@/lib/format";

export function StatusBadge({ status }: { status: PollStatus }) {
  const color = { DRAFT: "slate", SCHEDULED: "sky", ACTIVE: "green", CLOSED: "slate", ARCHIVED: "amber" } as const;
  return (
    <Badge color={color[status]}>
      {status === "ACTIVE" && <span className="live-dot size-1.5 rounded-full bg-emerald-500" />}
      {STATUS_LABEL[status]}
    </Badge>
  );
}

/** Odbrojavanje do početka ili kraja; osvežava se svake sekunde (useEffect + setInterval). */
export function Countdown({ target, prefix }: { target: string; prefix?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t); // čišćenje intervala kad se komponenta ukloni
  }, []);

  const diff = Math.max(0, new Date(target).getTime() - now);
  const d = Math.floor(diff / 86_400_000);
  const h = Math.floor((diff % 86_400_000) / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1000);

  return (
    <span className="tabular-nums">
      {prefix} {d > 0 && `${d}d `}
      {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
    </span>
  );
}

export function PollTimeInfo({ poll }: { poll: Pick<PollSummaryDto, "status" | "startsAt" | "endsAt"> }) {
  if (poll.status === "ACTIVE") return <>Završava se {formatRelative(poll.endsAt)}</>;
  if (poll.status === "SCHEDULED") return <>Počinje {formatRelative(poll.startsAt)}</>;
  if (poll.status === "CLOSED") return <>Završena {formatDateTime(poll.endsAt)}</>;
  return <>Početak {formatDateTime(poll.startsAt)}</>;
}

/** Kartica ankete za liste (istraživanje, moja glasanja). */
export function PollCard({ poll, href }: { poll: PollSummaryDto; href?: string }) {
  return (
    <Link href={href ?? `/ankete/${poll.id}`} className="group block h-full">
      <Card className="flex h-full flex-col p-5 transition-all group-hover:-translate-y-0.5 group-hover:shadow-md group-hover:ring-brand-200">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <StatusBadge status={poll.status} />
          <Badge color={poll.type === "ELECTION" ? "violet" : "brand"}>{TYPE_LABEL[poll.type]}</Badge>
          {poll.accessMode === "RESTRICTED" && (
            <Badge color="amber">
              <RiLockLine className="size-3" /> Pozvani
            </Badge>
          )}
          {poll.hasVoted && (
            <Badge color="green">
              <RiCheckboxCircleLine className="size-3" /> Glasali ste
            </Badge>
          )}
        </div>
        <h3 className="text-base font-semibold leading-snug text-slate-900 group-hover:text-brand-700">{poll.title}</h3>
        {poll.description && <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">{poll.description}</p>}
        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <RiTimeLine className="size-3.5" />
              <PollTimeInfo poll={poll} />
            </span>
            <span className="inline-flex items-center gap-1">
              <RiGroupLine className="size-3.5" /> {pluralGlas(poll.voteCount)}
            </span>
            <span className="inline-flex items-center gap-1">
              <RiQuestionLine className="size-3.5" /> {poll.questionCount} pit.
            </span>
            {poll.isAnonymous && (
              <span className="inline-flex items-center gap-1">
                <RiEyeOffLine className="size-3.5" /> Anonimno
              </span>
            )}
          </div>
          <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-400">
            <RiUserLine className="size-3.5" /> {poll.owner.firstName} {poll.owner.lastName}
          </p>
        </div>
      </Card>
    </Link>
  );
}

export function PollCardSkeleton() {
  return (
    <Card className="h-48 animate-pulse p-5">
      <div className="h-5 w-24 rounded bg-slate-100" />
      <div className="mt-4 h-5 w-3/4 rounded bg-slate-100" />
      <div className="mt-2 h-4 w-full rounded bg-slate-100" />
      <div className="mt-10 h-3 w-1/2 rounded bg-slate-100" />
    </Card>
  );
}
