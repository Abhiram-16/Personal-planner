import type { DayItem, DayType, DayView } from "@/server/domain/day";

/** A change the user made, shown at once while it saves. */
export type Change =
  | { type: "set-done"; id: string; done: boolean }
  | { type: "add"; areaId: string; item: DayItem }
  | { type: "remove"; id: string }
  | { type: "restore"; areaId: string | null; item: DayItem; index: number }
  // Only the label changes at once; which habits apply comes back from the server.
  | { type: "set-day-type"; dayType: DayType | null };

/** Where an item sits: its area (null for otherTasks) and its index there. */
export function locate(day: DayView, id: string): { areaId: string | null; index: number } | null {
  for (const area of day.areas) {
    const index = area.items.findIndex((i) => i.id === id);
    if (index !== -1) return { areaId: area.id, index };
  }
  const index = day.otherTasks.findIndex((i) => i.id === id);
  return index === -1 ? null : { areaId: null, index };
}

/** Returns a new day with the change applied. Never mutates `day`. */
export function applyChange(day: DayView, change: Change): DayView {
  const mapItems = (fn: (items: DayItem[], areaId: string | null) => DayItem[]): DayView => ({
    ...day,
    areas: day.areas.map((a) => ({ ...a, items: fn(a.items, a.id) })),
    otherTasks: fn(day.otherTasks, null),
  });

  switch (change.type) {
    case "set-day-type":
      return { ...day, dayType: change.dayType };
    case "set-done":
      return mapItems((items) =>
        items.map((i) => (i.id === change.id ? { ...i, done: change.done } : i)),
      );
    case "add":
      return mapItems((items, areaId) =>
        areaId === change.areaId ? [...items, change.item] : items,
      );
    case "remove":
      return mapItems((items) => items.filter((i) => i.id !== change.id));
    case "restore":
      return mapItems((items, areaId) => {
        if (areaId !== change.areaId || items.some((i) => i.id === change.item.id)) return items;
        const copy = [...items];
        copy.splice(Math.min(change.index, copy.length), 0, change.item);
        return copy;
      });
  }
}

/** Done and total counts for a list of items. */
export function progress(items: DayItem[]): { done: number; total: number } {
  return { done: items.filter((i) => i.done).length, total: items.length };
}

/** Tasks with no area are shown under "Other" in this colour. */
export const OTHER = { name: "Other", color: "#8a6d55" };

export type ColoredItem = DayItem & { color: string; areaName: string };

/** Every item of the day in list order, each with its area's name and colour. */
export function allItems(day: DayView): ColoredItem[] {
  return [
    ...day.areas.flatMap((area) =>
      area.items.map((item) => ({ ...item, color: area.color, areaName: area.name })),
    ),
    ...day.otherTasks.map((item) => ({ ...item, color: OTHER.color, areaName: OTHER.name })),
  ];
}
