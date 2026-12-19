import { localDate } from "@/lib/dates";
import { getCurrentProfile, requireContext } from "@/server/auth";
import { getDay } from "@/server/domain/day";
import { HabitsAndTasks } from "./HabitsAndTasks";

/** Loads today, in the user's own time zone, and hands it to the interactive card. */
export async function TodayList() {
  const ctx = await requireContext();
  const profile = await getCurrentProfile();
  const day = await getDay(ctx, { date: localDate(profile.timezone) });
  return <HabitsAndTasks day={day} />;
}

/** Shown while today loads. Same shape as the card, so nothing jumps. */
export function TodayListSkeleton() {
  return (
    <section
      className="rounded-hero bg-card p-[18px]"
      aria-busy="true"
      aria-label="Habits and tasks"
    >
      <h2 className="text-lg font-semibold">Habits and tasks</h2>
      <div className="mt-3 flex flex-col gap-3" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex min-h-[52px] items-center gap-3">
            <span className="size-[30px] rounded-full bg-line" />
            <span className="h-3.5 flex-1 rounded-full bg-line" />
          </div>
        ))}
      </div>
    </section>
  );
}
