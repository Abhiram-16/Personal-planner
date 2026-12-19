import { z } from "zod";
import type { DayProgress } from "@/lib/streak";
import type { Ctx } from "@/server/domain/context";
import { getDay } from "@/server/domain/day";
import { dayString } from "@/server/domain/inputs";

export const saveDayProgressInput = z.object({ date: dayString });

/**
 * Counts what is done on a day and saves it on the day's row, so the week
 * strip and the streak can read it later. Call it after any change to that
 * day's habits or tasks. Two steps, both safe to repeat: add the row if the
 * day has none, then set the counts (the app may update only the counts).
 */
export async function saveDayProgress(ctx: Ctx, input: unknown): Promise<DayProgress> {
  const { date } = saveDayProgressInput.parse(input);
  const { db, userId } = ctx;

  const day = await getDay(ctx, { date });
  const items = [...day.areas.flatMap((a) => a.items), ...day.otherTasks];
  const counts = { done_count: items.filter((i) => i.done).length, total_count: items.length };

  const added = await db
    .from("days")
    .upsert(
      { user_id: userId, date, ...counts },
      { onConflict: "user_id,date", ignoreDuplicates: true },
    );
  if (added.error) throw new Error(`saveDayProgress failed: ${added.error.message}`);

  const updated = await db.from("days").update(counts).eq("user_id", userId).eq("date", date);
  if (updated.error) throw new Error(`saveDayProgress failed: ${updated.error.message}`);

  return { date, done: counts.done_count, total: counts.total_count };
}

export const getProgressInput = z
  .object({ from: dayString, to: dayString })
  .refine((r) => r.from <= r.to, "from must not be after to");

/** The saved progress of every day from `from` to `to`, oldest first. Days never saved are left out. */
export async function getProgress(ctx: Ctx, input: unknown): Promise<DayProgress[]> {
  const { from, to } = getProgressInput.parse(input);
  const { db, userId } = ctx;

  const { data, error } = await db
    .from("days")
    .select("date, done_count, total_count")
    .eq("user_id", userId)
    .gte("date", from)
    .lte("date", to)
    .order("date");
  if (error) throw new Error(`getProgress failed: ${error.message}`);

  return (data ?? []).map((d) => ({ date: d.date, done: d.done_count, total: d.total_count }));
}
