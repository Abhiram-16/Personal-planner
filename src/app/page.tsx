import { Suspense } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { TodayList, TodayListSkeleton } from "@/components/today/TodayList";

export default function TodayPage({ searchParams }: PageProps<"/">) {
  return (
    <AppShell current="today" title="Today">
      <Suspense fallback={<TodayListSkeleton />}>
        <TodayList searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
