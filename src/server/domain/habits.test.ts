import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import { removeHabit, restoreHabit, toggleHabit } from "@/server/domain/habits";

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

describe("removeHabit and restoreHabit", () => {
  const now = "2026-12-18T09:15:00.000Z";
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(now));
  });
  afterEach(() => vi.useRealTimers());

  it.each([
    ["removeHabit", () => removeHabit, { deleted_at: now }],
    ["restoreHabit", () => restoreHabit, { deleted_at: null }],
  ] as const)("%s changes only the user's habit", async (_name, pick, change) => {
    const { db, calls } = fakeDb({});
    await pick()({ userId, db }, { habitId });
    expect(calls).toEqual([
      ["from", "habits"],
      ["update", change],
      ["eq", "user_id", userId],
      ["eq", "id", habitId],
    ]);
  });

  it("rejects a bad habit id", async () => {
    const { db, calls } = fakeDb({});
    await expect(removeHabit({ userId, db }, { habitId: "nope" })).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("reports a database error", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(restoreHabit({ userId, db }, { habitId })).rejects.toThrow(
      "restoreHabit failed: boom",
    );
  });
});
