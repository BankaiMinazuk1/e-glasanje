"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { PollDetailDto } from "@/shared/types";
import { RequireRole } from "@/components/RequireRole";
import { PollEditor } from "@/components/editor/PollEditor";
import { EmptyState, ErrorBox, LinkButton, PageHeader, PageLoader } from "@/components/ui";

function EditContent() {
  const { id } = useParams<{ id: string }>();
  const [poll, setPoll] = useState<PollDetailDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<PollDetailDto>(`/api/polls/${id}`).then(setPoll).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="mx-auto max-w-3xl px-4 py-10"><ErrorBox message={error} /></div>;
  if (!poll) return <PageLoader />;
  if (poll.status !== "DRAFT") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Anketa je objavljena"
          description="Pitanja objavljene ankete se ne mogu menjati, jer bi to promenilo ono na šta su učesnici već odgovarali. Možete napraviti kopiju."
          action={<LinkButton href={`/organizator/ankete/${poll.id}`}>Nazad na anketu</LinkButton>}
        />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader title="Izmena ankete" description={poll.title} />
      <PollEditor initial={poll} />
    </div>
  );
}

export default function EditPollPage() {
  return (
    <RequireRole roles={["ORGANIZER", "ADMIN"]}>
      <EditContent />
    </RequireRole>
  );
}
