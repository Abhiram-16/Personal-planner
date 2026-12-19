"use client";

import type { DayView } from "@/server/domain/day";
import { HabitsAndTasks } from "./HabitsAndTasks";
import { TodayHero } from "./TodayHero";
import { UndoToast } from "./UndoToast";
import { UpNext } from "./UpNext";
import { useToday } from "./use-today";

/** Today: the hero, the lists and the deck share one state, so they always agree. */
export function TodayBoard({ day, name }: { day: DayView; name: string | null }) {
  const today = useToday(day);
  return (
    <>
      <TodayHero view={today.view} name={name} onTick={today.tick} />
      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <HabitsAndTasks
          view={today.view}
          popped={today.popped}
          onTick={today.tick}
          onRemove={today.remove}
          onAdd={today.add}
        />
        <UpNext view={today.view} onTick={today.tick} />
      </div>
      <UndoToast message={today.toast} onClose={today.closeToast} />
    </>
  );
}
