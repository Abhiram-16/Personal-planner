import { z } from "zod";
import type { Ctx } from "@/server/domain/context";
import { type DayItem, taskItem } from "@/server/domain/day";
import { dayString, rowId } from "@/server/domain/inputs";

export const addTaskInput = z.object({
  areaId: rowId,
  date: dayString,
  title: z.string().trim().min(1, "Give the task a name").max(500),
});

/** Adds a task to an area on a date. */
export async function addTask(ctx: Ctx, input: unknown): Promise<DayItem> {
  const { areaId, date, title } = addTaskInput.parse(input);
  const { data, error } = await ctx.db
    .from("tasks")
    .insert({ user_id: ctx.userId, area_id: areaId, date, title })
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
