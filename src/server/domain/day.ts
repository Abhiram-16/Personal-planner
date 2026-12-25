import { z } from "zod";
import type { Ctx } from "@/server/domain/context";
import { dayString } from "@/server/domain/inputs";

export type DayItem = {
  id: string;
  kind: "habit" | "task";
  title: string;
  /** HH:MM, or null when the item has no set time. */
  time: string | null;
  done: boolean;
};

export type DayArea = { id: string; name: string; color: string; items: DayItem[] };

export type DayType = { id: string; name: string; color: string };

export type DayView = {
  date: string;
  /** The day type set for this date (Gym day, Rest day...), if any. */
  dayType: DayType | null;
  /** The day types the user can pick from, in their order. */
  dayTypes: DayType[];
  areas: DayArea[];
  /** Tasks whose area was archived or removed, so they never disappear. */
  otherTasks: DayItem[];
};

type AreaRow = { id: string; name: string; color: string };
type HabitRow = {
  id: string;
  area_id: string;
  title: string;
  time_of_day: string | null;
  day_type_ids: string[] | null;
};
type TaskRow = {
  id: string;
  area_id: string | null;
  title: string;
  time: string | null;
  done_at: string | null;
};

/** Postgres returns times as HH:MM:SS; the app shows HH:MM. */
const shortTime = (time: string | null) => (time ? time.slice(0, 5) : null);

export function taskItem(row: TaskRow): DayItem {
  return {
    id: row.id,
    kind: "task",
    title: row.title,
    time: shortTime(row.time),
    done: row.done_at !== null,
  };
}

/** A habit with no day types runs every day; otherwise only on those day types. */
export function habitRunsOn(habit: Pick<HabitRow, "day_type_ids">, dayTypeId: string | null) {
  if (habit.day_type_ids === null) return true;
  return dayTypeId !== null && habit.day_type_ids.includes(dayTypeId);
}

/** Shapes one day's rows into areas with their habits first, then tasks. */
export function buildDay(rows: {
  date: string;
  dayType: DayType | null;
  dayTypes: DayType[];
  areas: AreaRow[];
  habits: HabitRow[];
  doneHabitIds: string[];
  tasks: TaskRow[];
}): DayView {
  const done = new Set(rows.doneHabitIds);
  const areas: DayArea[] = rows.areas.map((a) => ({
    id: a.id,
    name: a.name,
    color: a.color,
    items: [],
  }));
  const byId = new Map(areas.map((a) => [a.id, a]));

  for (const habit of rows.habits) {
    if (!habitRunsOn(habit, rows.dayType?.id ?? null)) continue;
    byId.get(habit.area_id)?.items.push({
      id: habit.id,
      kind: "habit",
      title: habit.title,
      time: shortTime(habit.time_of_day),
      done: done.has(habit.id),
    });
  }

  const otherTasks: DayItem[] = [];
  for (const task of rows.tasks) {
    const area = task.area_id ? byId.get(task.area_id) : undefined;
    (area ? area.items : otherTasks).push(taskItem(task));
  }

  return { date: rows.date, dayType: rows.dayType, dayTypes: rows.dayTypes, areas, otherTasks };
}

export const getDayInput = z.object({ date: dayString });

/** Everything on the user's planner for one local date. */
export async function getDay(ctx: Ctx, input: unknown): Promise<DayView> {
  const { date } = getDayInput.parse(input);
  const { db, userId } = ctx;

  const [areas, habits, checks, tasks, day, dayTypes] = await Promise.all([
    db
      .from("areas")
      .select("id, name, color")
      .eq("user_id", userId)
      .is("archived_at", null)
      .is("deleted_at", null)
      .order("position")
      .order("created_at"),
    db
      .from("habits")
      .select("id, area_id, title, time_of_day, day_type_ids")
      .eq("user_id", userId)
      .is("archived_at", null)
      .is("deleted_at", null)
      .order("position")
      .order("created_at"),
    db.from("habit_checks").select("habit_id").eq("user_id", userId).eq("date", date),
    db
      .from("tasks")
      .select("id, area_id, title, time, done_at")
      .eq("user_id", userId)
      .eq("date", date)
      // Reminders (carry_over) have their own card and don't count as steps.
      .eq("carry_over", false)
      .is("deleted_at", null)
      .order("created_at"),
    db.from("days").select("day_type_id").eq("user_id", userId).eq("date", date).maybeSingle(),
    db
      .from("day_types")
      .select("id, name, color, deleted_at")
      .eq("user_id", userId)
      .order("position")
      .order("created_at"),
  ]);

  const failed = [areas, habits, checks, tasks, day, dayTypes].find((r) => r.error);
  if (failed?.error) throw new Error(`getDay failed: ${failed.error.message}`);

  const types = (dayTypes.data ?? []).map(({ deleted_at, ...type }) => ({
    type,
    removed: deleted_at !== null,
  }));
  return buildDay({
    date,
    // Looked up among all day types, so a day keeps its label even if that
    // type was later removed from the picker.
    dayType: types.find((t) => t.type.id === day.data?.day_type_id)?.type ?? null,
    dayTypes: types.filter((t) => !t.removed).map((t) => t.type),
    areas: areas.data ?? [],
    habits: habits.data ?? [],
    doneHabitIds: (checks.data ?? []).map((c) => c.habit_id),
    tasks: tasks.data ?? [],
  });
}
