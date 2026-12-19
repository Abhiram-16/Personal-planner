import { localDate } from "@/lib/dates";
import { getCurrentProfile, requireContext } from "@/server/auth";
import { getDay } from "@/server/domain/day";
import { Mountain } from "./Mountain";
import { TodayBoard } from "./TodayBoard";

/** Loads today, in the user's own time zone, and hands it to the interactive board. */
export async function TodayList() {
  const ctx = await requireContext();
  const profile = await getCurrentProfile();
  const day = await getDay(ctx, { date: localDate(profile.timezone) });
  return <TodayBoard day={day} name={profile.firstName} />;
}

/** Shown while today loads. Same shapes as the real thing, so nothing jumps. */
export function TodayListSkeleton() {
  return (
    <>
      <section
        className="grid overflow-hidden rounded-hero border border-line/70 bg-card lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]"
        aria-busy="true"
        aria-label="Today's climb"
      >
        <div className="relative flex flex-col lg:min-h-[300px]">
          <Mountain
            steps={[]}
            sky={null}
            hours={null}
            className="order-2 h-[220px] w-full lg:absolute lg:inset-0 lg:order-none lg:h-full"
          />
          <div className="relative px-5 pt-[22px] pb-3.5 lg:px-7 lg:pt-[26px]">
            <div className="h-10 w-64 max-w-full rounded-full bg-line/70" />
          </div>
        </div>
        <div className="min-h-[220px] border-t border-line lg:border-t-0 lg:border-l" />
      </section>
      <section
        className="max-w-[720px] rounded-hero bg-card p-[18px]"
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
    </>
  );
}
