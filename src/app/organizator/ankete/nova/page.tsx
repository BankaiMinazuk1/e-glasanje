"use client";

import { RequireRole } from "@/components/RequireRole";
import { PollEditor } from "@/components/editor/PollEditor";
import { PageHeader } from "@/components/ui";

export default function NewPollPage() {
  return (
    <RequireRole roles={["ORGANIZER", "ADMIN"]}>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <PageHeader title="Nova anketa" description="Popunite korake; anketa se čuva kao nacrt koji zatim objavljujete." />
        <PollEditor />
      </div>
    </RequireRole>
  );
}
