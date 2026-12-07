"use client";

import { useEffect, useMemo, useState } from "react";
import { RiCheckboxCircleLine, RiInboxLine, RiTimeLine, RiCheckDoubleLine } from "@remixicon/react";
import { api } from "@/lib/api-client";
import type { PollSummaryDto } from "@/shared/types";
import { RequireRole } from "@/components/RequireRole";
import { useAuth } from "@/components/providers/AuthProvider";
import { PollCard, PollCardSkeleton } from "@/components/polls/PollBits";
import { EmptyState, LinkButton, PageHeader, StatCard, Tabs } from "@/components/ui";

type Tab = "todo" | "active" | "upcoming" | "closed";

/** Kontrolna tabla glasača: ankete u kojima može da glasa i istorija učešća. */
function MyVotesContent() {
  const { user } = useAuth();
  const [items, setItems] = useState<PollSummaryDto[] | null>(null);
  const [tab, setTab] = useState<Tab>("todo");

  useEffect(() => {
    api.get<{ items: PollSummaryDto[] }>("/api/polls/available?tab=all").then((d) => setItems(d.items)).catch(() => setItems([]));
  }, []);

  const groups = useMemo(() => {
    const list = items ?? [];
    return {
      todo: list.filter((p) => p.status === "ACTIVE" && !p.hasVoted),
      active: list.filter((p) => p.status === "ACTIVE"),
      upcoming: list.filter((p) => p.status === "SCHEDULED"),
      closed: list.filter((p) => p.status === "CLOSED"),
    };
  }, [items]);

  const voted = (items ?? []).filter((p) => p.hasVoted).length;
  const shown = groups[tab];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        title={`Zdravo, ${user?.firstName}!`}
        description="Ovde su glasanja na koja ste pozvani i javne ankete koje su u toku."
        actions={<LinkButton href="/ankete" variant="outline">Istraži javne ankete</LinkButton>}
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Čeka vaš glas" value={items ? groups.todo.length : "–"} icon={<RiCheckDoubleLine className="size-5" />} />
        <StatCard label="Zakazano" value={items ? groups.upcoming.length : "–"} icon={<RiTimeLine className="size-5" />} />
        <StatCard label="Glasali ste" value={items ? voted : "–"} icon={<RiCheckboxCircleLine className="size-5" />} />
      </div>

      <div className="mb-6">
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "todo", label: "Za glasanje", count: groups.todo.length },
            { value: "active", label: "U toku", count: groups.active.length },
            { value: "upcoming", label: "Zakazane", count: groups.upcoming.length },
            { value: "closed", label: "Završene", count: groups.closed.length },
          ]}
        />
      </div>

      {!items ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <PollCardSkeleton key={i} />)}
        </div>
      ) : shown.length === 0 ? (
        <EmptyState
          icon={<RiInboxLine className="size-10" />}
          title={tab === "todo" ? "Sve ste završili" : "Nema anketa"}
          description={tab === "todo" ? "Trenutno nema glasanja koja čekaju vaš glas." : "U ovoj kategoriji nema anketa."}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => <PollCard key={p.id} poll={p} />)}
        </div>
      )}
    </div>
  );
}

export default function MyVotesPage() {
  return (
    <RequireRole>
      <MyVotesContent />
    </RequireRole>
  );
}
