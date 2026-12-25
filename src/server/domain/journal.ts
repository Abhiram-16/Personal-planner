import { z } from "zod";
import type { Ctx } from "@/server/domain/context";
import { dayString } from "@/server/domain/inputs";

export type Journal = { win: string; note: string };

export const getJournalInput = z.object({ date: dayString });

/** A day's win and notes; empty strings when nothing is written yet. */
export async function getJournal(ctx: Ctx, input: unknown): Promise<Journal> {
  const { date } = getJournalInput.parse(input);
  const { data, error } = await ctx.db
    .from("days")
    .select("win, note")
    .eq("user_id", ctx.userId)
    .eq("date", date)
    .maybeSingle();
  if (error) throw new Error(`getJournal failed: ${error.message}`);
  return { win: data?.win ?? "", note: data?.note ?? "" };
}

export const saveJournalInput = z
  .object({
    date: dayString,
    win: z.string().max(500).optional(),
    note: z.string().max(10_000).optional(),
  })
  .refine((j) => j.win !== undefined || j.note !== undefined, "Nothing to save");

/**
 * Saves a day's win, notes or both (whichever is given). Blank text is
 * stored as nothing. Like the other day writes, it adds the day's row if
 * needed, then updates only these columns; both steps are safe to repeat.
 */
export async function saveJournal(ctx: Ctx, input: unknown): Promise<void> {
  const { date, win, note } = saveJournalInput.parse(input);
  const { db, userId } = ctx;
  const blankToNull = (text: string) => (text.trim() ? text : null);
  const change = {
    ...(win !== undefined && { win: blankToNull(win) }),
    ...(note !== undefined && { note: blankToNull(note) }),
  };

  const added = await db
    .from("days")
    .upsert(
      { user_id: userId, date, ...change },
      { onConflict: "user_id,date", ignoreDuplicates: true },
    );
  if (added.error) throw new Error(`saveJournal failed: ${added.error.message}`);
  const updated = await db.from("days").update(change).eq("user_id", userId).eq("date", date);
  if (updated.error) throw new Error(`saveJournal failed: ${updated.error.message}`);
}
