import type { Metadata } from "next";
import { Suspense } from "react";
import { JournalDay, JournalSkeleton } from "@/components/journal/JournalDay";
import { AppShell } from "@/components/shell/AppShell";

export const metadata: Metadata = { title: "Journal · Summit" };

export default function JournalPage({ searchParams }: PageProps<"/journal">) {
  return (
    <AppShell current="journal" title="Journal">
      <Suspense fallback={<JournalSkeleton />}>
        <JournalDay searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
