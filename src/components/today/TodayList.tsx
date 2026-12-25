import { addDays, isDayString, localDate, weekOf } from "@/lib/dates";
import { getCurrentProfile, requireContext } from "@/server/auth";
import { getDay } from "@/server/domain/day";
import { getProgress } from "@/server/domain/progress";
import { getReminders } from "@/server/domain/tasks";
import { getTrackers } from "@/server/domain/trackers";
import { Mountain } from "./Mountain";
import { TodayBoard } from "./TodayBoard";

/** How far back saved progress is read, enough for any streak worth showing. */
const HISTORY_DAYS = 400;

/**
 * Loads the day on screen (today, in the user's own time zone, unless the
 * link names another date): its plan, the saved progress the week and streak
 * need, and that day's trackers and reminders. Then hands them to the board.
 */
export async function TodayList({ searchParams }: { searchParams: Promise<{ date?: unknown }> }) {
  const ctx = await requireContext();
  const profile = await getCurrentProfile();
  const today = localDate(profile.timezone);
  const { date: asked } = await searchParams;
  const date = typeof asked === "string" && isDayString(asked) ? asked : today;

  const week = weekOf(date);
  const from = [addDays(today, -HISTORY_DAYS), week[0]!].sort()[0]!;
  const to = [today, week[6]!].sort()[1]!;
  const [day, history, trackers, reminders] = await Promise.all([
    getDay(ctx, { date }),
    getProgress(ctx, { from, to }),
    getTrackers(ctx, { date }),
    getReminders(ctx, { date, timeZone: profile.timezone }),
  ]);
  return (
    <TodayBoard
      day={day}
      today={today}
      history={history}
      trackers={trackers}
      reminders={reminders}
      name={profile.firstName}
    />
  );
}

/** Shown while today loads. Same shapes as the real thing, so nothing jumps. */
export function TodayListSkeleton() {
  return (
    <div className="contents" aria-busy="true">
      <section
        className="grid grid-cols-1 items-stretch gap-[18px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]"
        aria-label="Today's climb"
      >
        <div className="flex flex-col justify-center gap-3.5 py-1.5" aria-hidden="true">
          <div className="h-9 w-4/5 rounded-full bg-line/70" />
          <div className="h-9 w-3/5 rounded-full bg-line/50" />
          <div className="h-4 w-2/3 rounded-full bg-line/50" />
        </div>
        <div className="relative min-h-[270px] overflow-hidden rounded-hero bg-card lg:min-h-[300px]">
          <Mountain steps={[]} sky={null} hours={null} className="absolute inset-0 size-full" />
        </div>
      </section>
      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {["This week", "Habits and tasks"].map((title, card) => (
          <section key={title} className="card p-5" aria-label={title}>
            <h2 className="text-[17px]">{title}</h2>
            <div className="mt-3 flex flex-col gap-3" aria-hidden="true">
              {Array.from({ length: card ? 4 : 1 }, (_, i) => (
                <div key={i} className="flex min-h-[46px] items-center gap-3 px-2">
                  <span className="size-[30px] rounded-full bg-line" />
                  <span className="h-3.5 flex-1 rounded-full bg-line" />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
