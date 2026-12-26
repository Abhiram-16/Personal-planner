import { z } from "zod";
import { likePattern, snippet } from "@/lib/snippet";
import type { Ctx } from "@/server/domain/context";

export type HabitHit = { id: string; title: string; archived: boolean };

export type TaskHit = {
  id: string;
  title: string;
  /** Null for a task in the inbox. */
  date: string | null;
  done: boolean;
  reminder: boolean;
};

export type JournalHit = {
  date: string;
  /** Which part matched: the day's win, or its notes. */
  field: "win" | "note";
  text: string;
};

export type SearchResults = { habits: HabitHit[]; tasks: TaskHit[]; journal: JournalHit[] };

export const searchInput = z.object({ query: z.string().trim().min(2).max(100) });

const LIMIT = 20;

/** Finds the user's habits, tasks, wins and notes that contain the query (case ignored). */
export async function search(ctx: Ctx, input: unknown): Promise<SearchResults> {
  const { query } = searchInput.parse(input);
  const pattern = likePattern(query);
  const { db, userId } = ctx;

  const [habits, tasks, wins, notes] = await Promise.all([
    db
      .from("habits")
      .select("id, title, archived_at")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .ilike("title", pattern)
      .order("position")
      .limit(LIMIT),
    db
      .from("tasks")
      .select("id, title, date, done_at, carry_over")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .ilike("title", pattern)
      .order("date", { ascending: false, nullsFirst: true })
      .limit(LIMIT),
    db
      .from("days")
      .select("date, win")
      .eq("user_id", userId)
      .ilike("win", pattern)
      .order("date", { ascending: false })
      .limit(LIMIT),
    db
      .from("days")
      .select("date, note")
      .eq("user_id", userId)
      .ilike("note", pattern)
      .order("date", { ascending: false })
      .limit(LIMIT),
  ]);
  const failed = [habits, tasks, wins, notes].find((r) => r.error);
  if (failed?.error) throw new Error(`search failed: ${failed.error.message}`);

  const journal: JournalHit[] = [
    ...(wins.data ?? []).map((d) => ({
      date: d.date,
      field: "win" as const,
      text: snippet(d.win ?? "", query),
    })),
    ...(notes.data ?? []).map((d) => ({
      date: d.date,
      field: "note" as const,
      text: snippet(d.note ?? "", query),
    })),
  ].sort((a, b) => (a.date === b.date ? (a.field === "win" ? -1 : 1) : a.date < b.date ? 1 : -1));

  return {
    habits: (habits.data ?? []).map((h) => ({
      id: h.id,
      title: h.title,
      archived: h.archived_at !== null,
    })),
    tasks: (tasks.data ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      date: t.date,
      done: t.done_at !== null,
      reminder: t.carry_over,
    })),
    journal: journal.slice(0, LIMIT),
  };
}
