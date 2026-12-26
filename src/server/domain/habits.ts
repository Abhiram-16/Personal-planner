import { z } from "zod";
import type { Database } from "@/server/db/types";
import type { Ctx } from "@/server/domain/context";
import { reorderInput, reorderRows } from "@/server/domain/areas";
import { dayString, rowId, timeString } from "@/server/domain/inputs";

export const toggleHabitInput = z.object({
  habitId: rowId,
  date: dayString,
  done: z.boolean(),
});

/**
 * Marks a habit done or not done on a date. It takes the state to set rather
 * than flipping it, so a repeated or retried call can't undo itself.
 */
export async function toggleHabit(ctx: Ctx, input: unknown): Promise<void> {
  const { habitId, date, done } = toggleHabitInput.parse(input);
  const { db, userId } = ctx;

  const { error } = done
    ? await db
        .from("habit_checks")
        .upsert(
          { user_id: userId, habit_id: habitId, date },
          { onConflict: "user_id,habit_id,date", ignoreDuplicates: true },
        )
    : await db
        .from("habit_checks")
        .delete()
        .eq("user_id", userId)
        .eq("habit_id", habitId)
        .eq("date", date);

  if (error) throw new Error(`toggleHabit failed: ${error.message}`);
}

export const habitIdInput = z.object({ habitId: rowId });

/**
 * Moves a habit to the trash. It leaves every day from then on, and its
 * checks stay so restoring it brings its history back.
 */
export async function removeHabit(ctx: Ctx, input: unknown): Promise<void> {
  const { habitId } = habitIdInput.parse(input);
  await setDeleted(ctx, habitId, new Date().toISOString(), "removeHabit");
}

/** Brings a habit back from the trash. */
export async function restoreHabit(ctx: Ctx, input: unknown): Promise<void> {
  const { habitId } = habitIdInput.parse(input);
  await setDeleted(ctx, habitId, null, "restoreHabit");
}

async function setDeleted(ctx: Ctx, habitId: string, deletedAt: string | null, name: string) {
  await updateHabitRow(ctx, habitId, { deleted_at: deletedAt }, name);
}

const habitTitle = z.string().trim().min(1, "Give the habit a name").max(200);
/** No day types, or an empty list, means every day. */
const habitDays = z
  .array(rowId)
  .max(20)
  .nullable()
  .transform((ids) => (ids && ids.length > 0 ? [...new Set(ids)] : null));

export const addHabitInput = z.object({
  areaId: rowId,
  title: habitTitle,
  time: timeString.nullable().default(null),
  dayTypeIds: habitDays.default(null),
});

/** Adds a habit at the end of its area. */
export async function addHabit(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const { areaId, title, time, dayTypeIds } = addHabitInput.parse(input);
  const last = await ctx.db
    .from("habits")
    .select("position")
    .eq("user_id", ctx.userId)
    .eq("area_id", areaId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (last.error) throw new Error(`addHabit failed: ${last.error.message}`);

  const { data, error } = await ctx.db
    .from("habits")
    .insert({
      user_id: ctx.userId,
      area_id: areaId,
      title,
      time_of_day: time,
      day_type_ids: dayTypeIds,
      position: (last.data?.position ?? -1) + 1,
    })
    .select("id")
    .single();
  if (error) throw new Error(`addHabit failed: ${error.message}`);
  return { id: data.id };
}

export const updateHabitInput = z
  .object({
    habitId: rowId,
    title: habitTitle.optional(),
    areaId: rowId.optional(),
    time: timeString.nullable().optional(),
    dayTypeIds: habitDays.optional(),
  })
  .refine(
    (v) => [v.title, v.areaId, v.time, v.dayTypeIds].some((x) => x !== undefined),
    "Nothing to change",
  );

/** Renames a habit, moves it to another area, or changes its time or days. */
export async function updateHabit(ctx: Ctx, input: unknown): Promise<void> {
  const { habitId, title, areaId, time, dayTypeIds } = updateHabitInput.parse(input);
  await updateHabitRow(
    ctx,
    habitId,
    { title, area_id: areaId, time_of_day: time, day_type_ids: dayTypeIds },
    "updateHabit",
  );
}

export const archiveHabitInput = z.object({ habitId: rowId, archived: z.boolean() });

/** Archives a habit (it leaves Today, its history stays) or brings it back. */
export async function setHabitArchived(ctx: Ctx, input: unknown): Promise<void> {
  const { habitId, archived } = archiveHabitInput.parse(input);
  const archived_at = archived ? new Date().toISOString() : null;
  await updateHabitRow(ctx, habitId, { archived_at }, "setHabitArchived");
}

/** Puts habits in the given order (the ids of one area, first to last). */
export async function reorderHabits(ctx: Ctx, input: unknown): Promise<void> {
  const { ids } = reorderInput.parse(input);
  await reorderRows(ctx, "habits", ids, "reorderHabits");
}

type HabitChange = Database["public"]["Tables"]["habits"]["Update"];

/** Sets columns on one of the user's habits; undefined values are left out. */
async function updateHabitRow(ctx: Ctx, habitId: string, change: HabitChange, name: string) {
  const { error } = await ctx.db
    .from("habits")
    .update(change)
    .eq("user_id", ctx.userId)
    .eq("id", habitId);
  if (error) throw new Error(`${name} failed: ${error.message}`);
}
