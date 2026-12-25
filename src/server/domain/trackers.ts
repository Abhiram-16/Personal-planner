import { z } from "zod";
import { daysBetween } from "@/lib/dates";
import type { Ctx } from "@/server/domain/context";
import { dayString, rowId } from "@/server/domain/inputs";

export type TrackerKind = "check" | "counter";

export type Tracker = {
  id: string;
  name: string;
  kind: TrackerKind;
  /** Shown after a counter's value, such as "litres". */
  unit: string | null;
  startDate: string;
  /** Day 1 is the start date; it counts up on its own. */
  dayNumber: number;
  /** That day's value: 1 for a ticked check, the count for a counter, 0 for none. */
  value: number;
};

export const getTrackersInput = z.object({ date: dayString });

/** The user's trackers that have started by `date`, with that day's values. */
export async function getTrackers(ctx: Ctx, input: unknown): Promise<Tracker[]> {
  const { date } = getTrackersInput.parse(input);
  const { db, userId } = ctx;

  const [trackers, logs] = await Promise.all([
    db
      .from("trackers")
      .select("id, name, kind, unit, start_date")
      .eq("user_id", userId)
      .is("archived_at", null)
      .is("deleted_at", null)
      .lte("start_date", date)
      .order("position")
      .order("created_at"),
    db.from("tracker_logs").select("tracker_id, value").eq("user_id", userId).eq("date", date),
  ]);
  const failed = [trackers, logs].find((r) => r.error);
  if (failed?.error) throw new Error(`getTrackers failed: ${failed.error.message}`);

  const values = new Map((logs.data ?? []).map((l) => [l.tracker_id, Number(l.value)]));
  return (trackers.data ?? []).map((t) => ({
    id: t.id,
    name: t.name,
    kind: t.kind === "counter" ? "counter" : "check",
    unit: t.unit,
    startDate: t.start_date,
    dayNumber: daysBetween(t.start_date, date) + 1,
    value: values.get(t.id) ?? 0,
  }));
}

export const addTrackerInput = z
  .object({
    name: z.string().trim().min(1, "Give the tracker a name").max(60),
    kind: z.enum(["check", "counter"]),
    unit: z.string().trim().max(20).optional(),
    startDate: dayString,
  })
  .transform(({ unit, ...rest }) => ({
    ...rest,
    unit: rest.kind === "counter" && unit ? unit : null,
  }));

/** Adds a tracker. A unit only applies to counters. */
export async function addTracker(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const { name, kind, unit, startDate } = addTrackerInput.parse(input);
  const { data, error } = await ctx.db
    .from("trackers")
    .insert({ user_id: ctx.userId, name, kind, unit, start_date: startDate })
    .select("id")
    .single();
  if (error) throw new Error(`addTracker failed: ${error.message}`);
  return data;
}

export const setTrackerValueInput = z.object({
  trackerId: rowId,
  date: dayString,
  // Up to two decimals, within numeric(8, 2).
  value: z
    .number()
    .min(0)
    .max(999_999)
    .refine((v) => Number.isInteger(v * 100), "At most two decimals"),
});

/**
 * Sets a tracker's value for a day: 1 or 0 for a check, the count for a
 * counter. Zero clears the day (deletes the row); anything else adds the row
 * if needed, then sets the value. Every step is safe to repeat.
 */
export async function setTrackerValue(ctx: Ctx, input: unknown): Promise<void> {
  const { trackerId, date, value } = setTrackerValueInput.parse(input);
  const { db, userId } = ctx;
  const mine = <T extends { eq: (c: string, v: string) => T }>(q: T) =>
    q.eq("user_id", userId).eq("tracker_id", trackerId).eq("date", date);

  if (value === 0) {
    const { error } = await mine(db.from("tracker_logs").delete());
    if (error) throw new Error(`setTrackerValue failed: ${error.message}`);
    return;
  }
  const added = await db
    .from("tracker_logs")
    .upsert(
      { user_id: userId, tracker_id: trackerId, date, value },
      { onConflict: "user_id,tracker_id,date", ignoreDuplicates: true },
    );
  if (added.error) throw new Error(`setTrackerValue failed: ${added.error.message}`);
  const updated = await mine(db.from("tracker_logs").update({ value }));
  if (updated.error) throw new Error(`setTrackerValue failed: ${updated.error.message}`);
}

export const trackerIdInput = z.object({ trackerId: rowId });

/** Moves a tracker to the trash (soft delete); its logs stay for a restore. */
export async function removeTracker(ctx: Ctx, input: unknown): Promise<void> {
  const { trackerId } = trackerIdInput.parse(input);
  await updateTracker(ctx, trackerId, { deleted_at: new Date().toISOString() }, "removeTracker");
}

/** Brings a tracker back from the trash. */
export async function restoreTracker(ctx: Ctx, input: unknown): Promise<void> {
  const { trackerId } = trackerIdInput.parse(input);
  await updateTracker(ctx, trackerId, { deleted_at: null }, "restoreTracker");
}

async function updateTracker(
  ctx: Ctx,
  trackerId: string,
  change: { deleted_at: string | null },
  name: string,
) {
  const { error } = await ctx.db
    .from("trackers")
    .update(change)
    .eq("user_id", ctx.userId)
    .eq("id", trackerId);
  if (error) throw new Error(`${name} failed: ${error.message}`);
}
