"use client";

import { startTransition, useCallback, useOptimistic, useState } from "react";
import {
  addTaskAction,
  removeHabitAction,
  removeTaskAction,
  restoreHabitAction,
  restoreTaskAction,
  setDayTypeAction,
  toggleHabitAction,
  toggleTaskAction,
} from "@/app/today-actions";
import type { DayArea, DayItem, DayType, DayView } from "@/server/domain/day";
import { applyChange, type Change, locate } from "./apply-change";
import type { ToastMessage } from "./UndoToast";

/** Items added here but not saved yet have a temporary id (see ItemRow). */
const TEMP = "new-";

/**
 * Today's state for every part of the page (hero and lists), so a tick
 * anywhere moves the climber at once. Every change shows immediately
 * (optimistic) and saves in the background; if a save fails, the change
 * rolls back on its own and a message says so.
 */
export function useToday(day: DayView) {
  const [view, show] = useOptimistic(day, applyChange);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [popped, setPopped] = useState<string | null>(null);
  // Stable, so the toast's timer doesn't restart on every re-render.
  const closeToast = useCallback(() => setToast(null), []);
  /** Shows a message, with Undo when the change can be reversed. */
  const notify = useCallback(
    (text: string, undo?: () => void) => setToast({ id: Date.now(), text, undo }),
    [],
  );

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
        : toggleTaskAction(view.date, { taskId: item.id, done }),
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
    const habit = item.kind === "habit";
    save({ type: "remove", id: item.id }, () =>
      habit
        ? removeHabitAction(view.date, { habitId: item.id })
        : removeTaskAction(view.date, { taskId: item.id }),
    );
    setToast({
      id: Date.now(),
      text: `Removed${habit ? " habit" : ""}: ${item.title}`,
      undo: () =>
        save({ type: "restore", item, ...place }, () =>
          habit
            ? restoreHabitAction(view.date, { habitId: item.id })
            : restoreTaskAction(view.date, { taskId: item.id }),
        ),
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

  function setDayType(dayType: DayType | null) {
    const before = view.dayType;
    if (before?.id === dayType?.id) return;
    const apply = (to: DayType | null) =>
      save({ type: "set-day-type", dayType: to }, () =>
        setDayTypeAction({ date: view.date, dayTypeId: to?.id ?? null }),
      );
    apply(dayType);
    setToast({
      id: Date.now(),
      text: dayType ? `Day type: ${dayType.name}` : "Day type cleared",
      undo: () => apply(before),
    });
  }

  return { view, popped, toast, closeToast, notify, tick, remove, add, setDayType };
}
