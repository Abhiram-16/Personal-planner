import { z } from "zod";
import type { Ctx } from "@/server/domain/context";
import { dayString, rowId } from "@/server/domain/inputs";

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
  const { error } = await ctx.db
    .from("habits")
    .update({ deleted_at: deletedAt })
    .eq("user_id", ctx.userId)
    .eq("id", habitId);
  if (error) throw new Error(`${name} failed: ${error.message}`);
}
