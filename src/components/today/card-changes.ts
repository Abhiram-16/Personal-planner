import type { Reminder } from "@/server/domain/tasks";
import type { Tracker } from "@/server/domain/trackers";

/** A change to the Trackers card, shown at once while it saves. */
export type TrackerChange =
  { type: "set"; id: string; value: number } | { type: "remove"; id: string };

export function applyTrackerChange(trackers: Tracker[], change: TrackerChange): Tracker[] {
  switch (change.type) {
    case "set":
      return trackers.map((t) => (t.id === change.id ? { ...t, value: change.value } : t));
    case "remove":
      return trackers.filter((t) => t.id !== change.id);
  }
}

/** A change to the Reminders card, shown at once while it saves. */
export type ReminderChange =
  | { type: "set-done"; id: string; done: boolean }
  | { type: "add"; reminder: Reminder }
  | { type: "remove"; id: string }
  | { type: "restore"; reminder: Reminder; index: number };

export function applyReminderChange(reminders: Reminder[], change: ReminderChange): Reminder[] {
  switch (change.type) {
    case "set-done":
      return reminders.map((r) => (r.id === change.id ? { ...r, done: change.done } : r));
    case "add":
      return [...reminders, change.reminder];
    case "remove":
      return reminders.filter((r) => r.id !== change.id);
    case "restore": {
      if (reminders.some((r) => r.id === change.reminder.id)) return reminders;
      const copy = [...reminders];
      copy.splice(Math.min(change.index, copy.length), 0, change.reminder);
      return copy;
    }
  }
}

/** A counter's next value after a step, never below zero, kept to two decimals. */
export function stepCounter(value: number, step: number): number {
  return Math.max(0, Math.round((value + step) * 100) / 100);
}
