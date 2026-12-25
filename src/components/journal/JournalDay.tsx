import Link from "next/link";
import { isDayString, localDate } from "@/lib/dates";
import { getCurrentProfile, requireContext } from "@/server/auth";
import { getJournal } from "@/server/domain/journal";
import { DayNav } from "@/components/DayNav";
import { JournalEditor } from "./JournalEditor";

/** Loads one day's win and notes (today unless the link names a date). */
export async function JournalDay({ searchParams }: { searchParams: Promise<{ date?: unknown }> }) {
  const ctx = await requireContext();
  const profile = await getCurrentProfile();
  const today = localDate(profile.timezone);
  const { date: asked } = await searchParams;
  const date = typeof asked === "string" && isDayString(asked) ? asked : today;
  const journal = await getJournal(ctx, { date });

  return (
    <>
      <JournalHeader>
        <DayNav date={date} today={today} page="/journal" />
        {date !== today && (
          <Link
            href="/journal"
            className="flex h-11 items-center rounded-full bg-soft px-4 text-sm font-bold text-soft-ink"
          >
            Today
          </Link>
        )}
      </JournalHeader>
      {/* Keyed by date, so each day starts from its own saved text. */}
      <JournalEditor key={date} date={date} isToday={date === today} initial={journal} />
    </>
  );
}

function JournalHeader({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3.5 px-0.5 py-1">
      <h1 className="text-[32px] leading-[1.12] font-semibold tracking-[-0.02em] lg:text-[40px]">
        Journal.
        <span className="block font-medium text-mute">One win, a few lines.</span>
      </h1>
      <div className="flex min-h-11 flex-wrap items-center gap-2.5">{children}</div>
    </div>
  );
}

/** Shown while the day loads, in the same shapes. */
export function JournalSkeleton() {
  return (
    <div className="contents" aria-busy="true">
      <JournalHeader />
      <div className="grid max-w-[880px] gap-[18px]" aria-hidden="true">
        <div className="card h-[150px]" />
        <div className="card h-[340px]" />
      </div>
    </div>
  );
}
