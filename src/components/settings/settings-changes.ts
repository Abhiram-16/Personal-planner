import type { AreaSetting, AreaSettings, HabitSetting } from "@/server/domain/areas";

/** A change shown at once on the Settings screen, before the server confirms it. */
export type SettingsChange =
  | { type: "area"; areaId: string; name?: string; color?: string; archived?: boolean }
  | { type: "areas-order"; ids: string[] }
  | {
      type: "habit";
      habitId: string;
      title?: string;
      areaId?: string;
      time?: string | null;
      dayTypeIds?: string[] | null;
      archived?: boolean;
    }
  | { type: "habits-order"; areaId: string; ids: string[] };

/** Returns `list` in the order of `ids`; anything not named keeps its place at the end. */
export function inOrder<T extends { id: string }>(list: T[], ids: string[]): T[] {
  const rank = new Map(ids.map((id, i) => [id, i]));
  return [...list].sort((a, b) => (rank.get(a.id) ?? ids.length) - (rank.get(b.id) ?? ids.length));
}

/** The ids of `list` with `id` moved one place up (-1) or down (+1), or null at an end. */
export function moved(list: { id: string }[], id: string, by: -1 | 1): string[] | null {
  const ids = list.map((x) => x.id);
  const from = ids.indexOf(id);
  const to = from + by;
  if (from === -1 || to < 0 || to >= ids.length) return null;
  [ids[from], ids[to]] = [ids[to]!, ids[from]!];
  return ids;
}

/** The fields of a change that were given, without its type and id. */
const fields = <T extends object>(change: T, ...skip: string[]) =>
  Object.fromEntries(
    Object.entries(change).filter(([k, v]) => v !== undefined && k !== "type" && !skip.includes(k)),
  ) as Partial<T>;

/** Returns new settings with the change applied. Never mutates `settings`. */
export function applySettingsChange(settings: AreaSettings, change: SettingsChange): AreaSettings {
  const mapAreas = (fn: (area: AreaSetting) => AreaSetting) => ({
    ...settings,
    areas: settings.areas.map(fn),
  });

  switch (change.type) {
    case "area": {
      const rest = fields(change, "areaId");
      return mapAreas((a) => (a.id === change.areaId ? { ...a, ...rest } : a));
    }
    case "areas-order":
      return { ...settings, areas: inOrder(settings.areas, change.ids) };
    case "habits-order":
      return mapAreas((a) =>
        a.id === change.areaId ? { ...a, habits: inOrder(a.habits, change.ids) } : a,
      );
    case "habit": {
      const { habitId } = change;
      const rest = fields(change, "habitId");
      const habit = settings.areas.flatMap((a) => a.habits).find((h) => h.id === habitId);
      if (!habit) return settings;
      const updated = { ...habit, ...rest } as HabitSetting;
      return mapAreas((a) => {
        const without = a.habits.filter((h) => h.id !== habitId);
        if (a.id === updated.areaId) {
          // Same area: keep its place. A new area: it goes to the end.
          return {
            ...a,
            habits:
              a.id === habit.areaId
                ? a.habits.map((h) => (h.id === habitId ? updated : h))
                : [...without, updated],
          };
        }
        return without.length === a.habits.length ? a : { ...a, habits: without };
      });
    }
  }
}
