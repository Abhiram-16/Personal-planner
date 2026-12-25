"use client";

import { summitStreak, type DayProgress, withDay } from "@/lib/streak";
import type { DayView } from "@/server/domain/day";
import type { Reminder } from "@/server/domain/tasks";
import type { Tracker } from "@/server/domain/trackers";
import { allItems, progress } from "./apply-change";
import { HabitsAndTasks } from "./HabitsAndTasks";
import { RemindersCard } from "./RemindersCard";
import { Schedule } from "./Schedule";
import { TodayHero } from "./TodayHero";
import { TrackersCard } from "./TrackersCard";
import { UndoToast } from "./UndoToast";
import { UpNext } from "./UpNext";
import { useToday } from "./use-today";
import { WeekCard } from "./WeekCard";

/**
 * The day on screen: the hero, the week, the lists and the deck share one
 * state, so they always agree. The day's live count replaces its saved one,
 * so a tick moves its ring and the streak at once.
 */
export function TodayBoard({
  day,
  today,
  history,
  trackers,
  reminders,
  name,
}: {
  day: DayView;
  today: string;
  history: DayProgress[];
  trackers: Tracker[];
  reminders: Reminder[];
  name: string | null;
}) {
  const board = useToday(day);
  const live = progress(allItems(board.view));
  const days = withDay(history, { date: board.view.date, ...live });
  const isToday = board.view.date === today;

  return (
    <>
      <TodayHero
        view={board.view}
        today={today}
        name={name}
        streak={summitStreak(days, today)}
        onTick={board.tick}
        onDayType={board.setDayType}
      />
      {/* Two stacks on laptop. On phone the right stack (week and what's next)
          comes first, then the lists. */}
      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-[18px] lg:col-start-2 lg:row-start-1">
          <WeekCard date={board.view.date} today={today} days={days}>
            <Schedule view={board.view} isToday={isToday} onTick={board.tick} />
          </WeekCard>
          <UpNext view={board.view} isToday={isToday} onTick={board.tick} />
        </div>
        <div className="flex flex-col gap-[18px] lg:col-start-1 lg:row-start-1">
          <HabitsAndTasks
            view={board.view}
            popped={board.popped}
            onTick={board.tick}
            onRemove={board.remove}
            onAdd={board.add}
          />
          <RemindersCard reminders={reminders} date={board.view.date} notify={board.notify} />
          <TrackersCard trackers={trackers} date={board.view.date} notify={board.notify} />
        </div>
      </div>
      <UndoToast message={board.toast} onClose={board.closeToast} />
    </>
  );
}
