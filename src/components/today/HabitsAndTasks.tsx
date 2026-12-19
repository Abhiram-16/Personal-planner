"use client";

import { startTransition, useCallback, useOptimistic, useState } from "react";
import {
  addTaskAction,
  removeTaskAction,
  restoreTaskAction,
  toggleHabitAction,
  toggleTaskAction,
} from "@/app/today-actions";
import type { DayArea, DayItem, DayView } from "@/server/domain/day";
import { AddTask } from "./AddTask";
import { applyChange, type Change, locate, progress } from "./apply-change";
import { ItemRow } from "./ItemRow";
import { type ToastMessage, UndoToast } from "./UndoToast";

/** Items added here but not saved yet have a temporary id (see ItemRow). */
const TEMP = "new-";

/**
 * Today's habits and tasks, grouped by area. Every change shows at once
 * (optimistic) and saves in the background; if a save fails, the change
 * rolls back on its own and a message says so.
 */
export function HabitsAndTasks({ day }: { day: DayView }) {
  const [view, show] = useOptimistic(day, applyChange);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [popped, setPopped] = useState<string | null>(null);
  // Stable, so the toast's timer doesn't restart on every re-render.
  const closeToast = useCallback(() => setToast(null), []);

  function save(change: Change, write: () => Promise<unknown>) {
    startTransition(async () => {
      show(change);
      try {
        await write();
      } catch {
        setToast({ id: Date.now(), text: "Couldn't save that. Check your connection." });
      }
    });
  }

  function setDone(item: DayItem, done: boolean) {
    save({ type: "set-done", id: item.id, done }, () =>
      item.kind === "habit"
        ? toggleHabitAction({ habitId: item.id, date: view.date, done })
        : toggleTaskAction({ taskId: item.id, done }),
    );
  }

  function tick(item: DayItem) {
    const done = !item.done;
    setDone(item, done);
    setPopped(done ? item.id : null);
    setToast({
      id: Date.now(),
      text: `${done ? "Done" : "Unticked"}: ${item.title}`,
      undo: () => setDone(item, !done),
    });
  }

  function remove(item: DayItem) {
    const place = locate(view, item.id);
    if (!place) return;
    save({ type: "remove", id: item.id }, () => removeTaskAction({ taskId: item.id }));
    setToast({
      id: Date.now(),
      text: `Removed: ${item.title}`,
      undo: () =>
        save({ type: "restore", item, ...place }, () => restoreTaskAction({ taskId: item.id })),
    });
  }

  function add(area: DayArea, title: string) {
    const item: DayItem = {
      id: `${TEMP}${crypto.randomUUID()}`,
      kind: "task",
      title,
      time: null,
      done: false,
    };
    save({ type: "add", areaId: area.id, item }, () =>
      addTaskAction({ areaId: area.id, date: view.date, title }),
    );
  }

  const all = [...view.areas.flatMap((a) => a.items), ...view.otherTasks];
  const total = progress(all);

  return (
    <section className="rounded-hero bg-card px-[18px] pt-[18px] pb-3" aria-labelledby="ht-title">
      <div className="mb-1.5 flex items-center gap-2.5">
        <h2 id="ht-title" className="flex-1 text-lg font-semibold">
          Habits and tasks
        </h2>
        <span className="text-sm font-bold text-mute tabular-nums">
          {total.done}/{total.total}
        </span>
      </div>

      {view.areas.map((area) => (
        <AreaGroup key={area.id} area={area}>
          {area.items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              color={area.color}
              pop={popped === item.id}
              onTick={tick}
              onRemove={remove}
            />
          ))}
          <AddTask areaName={area.name} onAdd={(title) => add(area, title)} />
        </AreaGroup>
      ))}

      {view.otherTasks.length > 0 && (
        <AreaGroup area={{ id: "other", name: "Other", color: "#8a6d55", items: view.otherTasks }}>
          {view.otherTasks.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              color="#8a6d55"
              pop={popped === item.id}
              onTick={tick}
              onRemove={remove}
            />
          ))}
        </AreaGroup>
      )}

      <UndoToast message={toast} onClose={closeToast} />
    </section>
  );
}

function AreaGroup({ area, children }: { area: DayArea; children: React.ReactNode }) {
  const { done, total } = progress(area.items);
  const headingId = `area-${area.id}`;
  return (
    <div className="mt-3 first-of-type:mt-1">
      <div className="flex items-center gap-2 text-[15px] font-bold">
        <span className="size-2.5 flex-none rounded-full" style={{ background: area.color }} />
        <h3 id={headingId} className="font-sans text-[15px] font-bold">
          {area.name}
        </h3>
        <span className="ml-auto text-[13px] text-mute tabular-nums">
          {done}/{total}
        </span>
        <span
          className="h-1.5 w-[clamp(60px,18%,120px)] overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-labelledby={headingId}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
        >
          <span
            className="block h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: total ? `${(done / total) * 100}%` : 0, background: area.color }}
          />
        </span>
      </div>
      <ul className="m-0 list-none p-0" aria-labelledby={headingId}>
        {children}
      </ul>
    </div>
  );
}
