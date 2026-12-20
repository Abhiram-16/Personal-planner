import { z } from "zod";
import type { Ctx } from "@/server/domain/context";
import { dayString, rowId } from "@/server/domain/inputs";

export const setDayTypeInput = z.object({ date: dayString, dayTypeId: rowId.nullable() });

/**
 * Sets the day type for a date (Gym day, Rest day...), or clears it with
 * null. Which habits apply that day follows from it. Like saveDayProgress it
 * runs in two steps, both safe to repeat: add the day's row if it has none,
 * then set the day type (the app may update only some columns of a day).
 * The database refuses a day type that belongs to someone else.
 */
export async function setDayType(ctx: Ctx, input: unknown): Promise<void> {
  const { date, dayTypeId } = setDayTypeInput.parse(input);
  const { db, userId } = ctx;

  const added = await db
    .from("days")
    .upsert(
      { user_id: userId, date, day_type_id: dayTypeId },
      { onConflict: "user_id,date", ignoreDuplicates: true },
    );
  if (added.error) throw new Error(`setDayType failed: ${added.error.message}`);

  const updated = await db
    .from("days")
    .update({ day_type_id: dayTypeId })
    .eq("user_id", userId)
    .eq("date", date);
  if (updated.error) throw new Error(`setDayType failed: ${updated.error.message}`);
}
