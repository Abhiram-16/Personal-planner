import { describe, expect, it } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import { toggleHabit } from "@/server/domain/habits";

const userId = "00000000-0000-4000-8000-00000000000a";
const habitId = "30000000-0000-4000-8000-000000000001";

describe("toggleHabit", () => {
  it("adds a check when done, ignoring one that already exists", async () => {
    const { db, calls } = fakeDb({});
    await toggleHabit({ userId, db }, { habitId, date: "2026-12-18", done: true });
    expect(calls).toEqual([
      ["from", "habit_checks"],
      [
        "upsert",
        { user_id: userId, habit_id: habitId, date: "2026-12-18" },
        { onConflict: "user_id,habit_id,date", ignoreDuplicates: true },
      ],
    ]);
  });

  it("removes only that day's check when not done", async () => {
    const { db, calls } = fakeDb({});
    await toggleHabit({ userId, db }, { habitId, date: "2026-12-18", done: false });
    expect(calls).toEqual([
      ["from", "habit_checks"],
      ["delete"],
      ["eq", "user_id", userId],
      ["eq", "habit_id", habitId],
      ["eq", "date", "2026-12-18"],
    ]);
  });

  it.each([
    { habitId: "not-a-uuid", date: "2026-12-18", done: true },
    { habitId, date: "2026-12-32", done: true },
    { habitId, date: "2026-12-18", done: "yes" },
  ])("rejects bad input %j", async (input) => {
    const { db, calls } = fakeDb({});
    await expect(toggleHabit({ userId, db }, input)).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("throws when the write fails", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(
      toggleHabit({ userId, db }, { habitId, date: "2026-12-18", done: true }),
    ).rejects.toThrow("toggleHabit failed: boom");
  });
});
