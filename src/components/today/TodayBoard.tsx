"use client";

import type { DayView } from "@/server/domain/day";
import { HabitsAndTasks } from "./HabitsAndTasks";
import { TodayHero } from "./TodayHero";
import { UndoToast } from "./UndoToast";
import { useToday } from "./use-today";

/** Today: the hero and the lists share one state, so they always agree. */
export function TodayBoard({ day, name }: { day: DayView; name: string | null }) {
  const today = useToday(day);
  return (
    <>
      <TodayHero view={today.view} name={name} onTick={today.tick} />
      <div className="max-w-[720px]">
        <HabitsAndTasks
          view={today.view}
          popped={today.popped}
          onTick={today.tick}
          onRemove={today.remove}
          onAdd={today.add}
        />
      </div>
      <UndoToast message={today.toast} onClose={today.closeToast} />
    </>
  );
}
