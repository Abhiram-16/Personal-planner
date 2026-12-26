import { z } from "zod";
import { addDays, isTimeZone, localDate } from "@/lib/dates";
import type { Ctx } from "@/server/domain/context";
import { type DayItem, taskItem } from "@/server/domain/day";
import { dayString, rowId, timeString } from "@/server/domain/inputs";

export const addTaskInput = z.object({
  areaId: rowId,
  date: dayString,
  title: z.string().trim().min(1, "Give the task a name").max(500),
  time: timeString.nullable().default(null),
});

/** Adds a task to an area on a date, at a time if one is given. */
export async function addTask(ctx: Ctx, input: unknown): Promise<DayItem> {
  const { areaId, date, title, time } = addTaskInput.parse(input);
  const { data, error } = await ctx.db
    .from("tasks")
    .insert({ user_id: ctx.userId, area_id: areaId, date, title, time })
    .select("id, area_id, title, time, done_at")
    .single();
  if (error) throw new Error(`addTask failed: ${error.message}`);
  return taskItem(data);
}

export const toggleTaskInput = z.object({ taskId: rowId, done: z.boolean() });

/** Marks a task done or not done. Takes the state to set, like toggleHabit. */
export async function toggleTask(ctx: Ctx, input: unknown): Promise<void> {
  const { taskId, done } = toggleTaskInput.parse(input);
  // done_at is an instant, so UTC is right here (unlike a day).
  await updateTask(ctx, taskId, { done_at: done ? new Date().toISOString() : null }, "toggleTask");
}

export const taskIdInput = z.object({ taskId: rowId });

/** Moves a task to the trash (soft delete). */
export async function removeTask(ctx: Ctx, input: unknown): Promise<void> {
  const { taskId } = taskIdInput.parse(input);
  await updateTask(ctx, taskId, { deleted_at: new Date().toISOString() }, "removeTask");
}

/** Brings a task back from the trash. */
export async function restoreTask(ctx: Ctx, input: unknown): Promise<void> {
  const { taskId } = taskIdInput.parse(input);
  await updateTask(ctx, taskId, { deleted_at: null }, "restoreTask");
}

async function updateTask(
  ctx: Ctx,
  taskId: string,
  change: { done_at?: string | null; deleted_at?: string | null },
  name: string,
) {
  const { error } = await ctx.db
    .from("tasks")
    .update(change)
    .eq("user_id", ctx.userId)
    .eq("id", taskId);
  if (error) throw new Error(`${name} failed: ${error.message}`);
}

/** A reminder: a task that shows every day from its date until it is done. */
export type Reminder = {
  id: string;
  title: string;
  /** The day it was added (it has shown every day since). */
  since: string;
  done: boolean;
};

export const addReminderInput = z.object({
  date: dayString,
  title: z.string().trim().min(1, "Give the reminder a name").max(500),
});

/** Adds a reminder starting on `date`. Reminders have no area. */
export async function addReminder(ctx: Ctx, input: unknown): Promise<Reminder> {
  const { date, title } = addReminderInput.parse(input);
  const { data, error } = await ctx.db
    .from("tasks")
    .insert({ user_id: ctx.userId, date, title, carry_over: true })
    .select("id, title, date")
    .single();
  if (error) throw new Error(`addReminder failed: ${error.message}`);
  return { id: data.id, title: data.title, since: data.date ?? date, done: false };
}

export const getRemindersInput = z.object({
  date: dayString,
  timeZone: z.string().refine(isTimeZone, "Unknown time zone"),
});

/**
 * The reminders to show on `date`: added on or before it, and not done
 * before it. One done that day shows as done; one done later shows as still
 * open, as it was then. Done days are local dates in the user's time zone.
 */
export async function getReminders(ctx: Ctx, input: unknown): Promise<Reminder[]> {
  const { date, timeZone } = getRemindersInput.parse(input);
  // Done within the last day or two in UTC covers every time zone; the exact
  // local day is checked below.
  const doneSince = `${addDays(date, -2)}T00:00:00Z`;
  const { data, error } = await ctx.db
    .from("tasks")
    .select("id, title, date, done_at")
    .eq("user_id", ctx.userId)
    .eq("carry_over", true)
    .is("deleted_at", null)
    .lte("date", date)
    .or(`done_at.is.null,done_at.gte.${doneSince}`)
    .order("date")
    .order("created_at");
  if (error) throw new Error(`getReminders failed: ${error.message}`);

  return (data ?? []).flatMap((row) => {
    const doneDay = row.done_at ? localDate(timeZone, new Date(row.done_at)) : null;
    if (doneDay !== null && doneDay < date) return [];
    return [{ id: row.id, title: row.title, since: row.date ?? date, done: doneDay === date }];
  });
}
