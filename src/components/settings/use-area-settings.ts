"use client";

import { startTransition, useCallback, useOptimistic, useState } from "react";
import {
  addAreaAction,
  addHabitAction,
  reorderAreasAction,
  reorderHabitsAction,
  setAreaArchivedAction,
  setHabitArchivedAction,
  updateAreaAction,
  updateHabitAction,
} from "@/app/settings/actions";
import type { ToastMessage } from "@/components/today/UndoToast";
import type { AreaSetting, AreaSettings, HabitSetting } from "@/server/domain/areas";
import { applySettingsChange, moved, type SettingsChange } from "./settings-changes";

export type HabitChange = {
  title?: string;
  areaId?: string;
  time?: string | null;
  dayTypeIds?: string[] | null;
};

const FAILED = "Couldn't save that. Check your connection.";

/**
 * The Settings screen's state: the user's areas and habits with changes shown
 * at once (then confirmed by the server), and a toast with Undo.
 */
export function useAreaSettings(settings: AreaSettings) {
  const [view, apply] = useOptimistic(settings, applySettingsChange);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const notify = useCallback(
    (text: string, undo?: () => void) => setToast({ id: Date.now(), text, undo }),
    [],
  );
  const closeToast = useCallback(() => setToast(null), []);

  function save(change: SettingsChange | null, write: () => Promise<void>) {
    startTransition(async () => {
      if (change) apply(change);
      try {
        await write();
      } catch {
        notify(FAILED);
      }
    });
  }

  /** Runs a write that has no instant preview; resolves to whether it worked. */
  async function create(write: () => Promise<void>): Promise<boolean> {
    try {
      await write();
      return true;
    } catch {
      notify(FAILED);
      return false;
    }
  }

  const ops = {
    updateArea(area: AreaSetting, change: { name?: string; color?: string }) {
      save({ type: "area", areaId: area.id, ...change }, () =>
        updateAreaAction({ areaId: area.id, ...change }),
      );
    },
    archiveArea(area: AreaSetting, archived: boolean) {
      const run = (to: boolean) =>
        save({ type: "area", areaId: area.id, archived: to }, () =>
          setAreaArchivedAction({ areaId: area.id, archived: to }),
        );
      run(archived);
      notify(archived ? `Archived ${area.name}` : `Restored ${area.name}`, () => run(!archived));
    },
    moveArea(area: AreaSetting, by: -1 | 1) {
      const open = view.areas.filter((a) => !a.archived);
      const ids = moved(open, area.id, by);
      if (!ids) return;
      const all = [...ids, ...view.areas.filter((a) => a.archived).map((a) => a.id)];
      save({ type: "areas-order", ids: all }, () => reorderAreasAction({ ids: all }));
    },
    addArea: (name: string, color: string) => create(() => addAreaAction({ name, color })),
    addHabit: (area: AreaSetting, title: string) =>
      create(() => addHabitAction({ areaId: area.id, title })),
    updateHabit(habit: HabitSetting, change: HabitChange) {
      save({ type: "habit", habitId: habit.id, ...change }, () =>
        updateHabitAction({ habitId: habit.id, ...change }),
      );
    },
    archiveHabit(habit: HabitSetting, archived: boolean) {
      const run = (to: boolean) =>
        save({ type: "habit", habitId: habit.id, archived: to }, () =>
          setHabitArchivedAction({ habitId: habit.id, archived: to }),
        );
      run(archived);
      notify(archived ? `Archived ${habit.title}` : `Restored ${habit.title}`, () =>
        run(!archived),
      );
    },
    moveHabit(habit: HabitSetting, by: -1 | 1) {
      const area = view.areas.find((a) => a.id === habit.areaId);
      if (!area) return;
      const ids = moved(
        area.habits.filter((h) => !h.archived),
        habit.id,
        by,
      );
      if (!ids) return;
      const all = [...ids, ...area.habits.filter((h) => h.archived).map((h) => h.id)];
      save({ type: "habits-order", areaId: area.id, ids: all }, () =>
        reorderHabitsAction({ ids: all }),
      );
    },
  };

  return { view, ops, toast, closeToast };
}

export type AreaOps = ReturnType<typeof useAreaSettings>["ops"];
