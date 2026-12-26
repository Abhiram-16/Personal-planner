import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import {
  addHabit,
  removeHabit,
  reorderHabits,
  restoreHabit,
  setHabitArchived,
  toggleHabit,
  updateHabit,
} from "@/server/domain/habits";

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

describe("addHabit", () => {
  const areaId = "10000000-0000-4000-8000-000000000001";
  const gym = "20000000-0000-4000-8000-000000000001";

  it("adds a habit after the last one in its area", async () => {
    const { db, calls } = fakeDb({ data: { id: habitId, position: 2 } });
    await expect(
      addHabit(
        { userId, db },
        { areaId, title: " Stretch ", time: "07:30", dayTypeIds: [gym, gym] },
      ),
    ).resolves.toEqual({ id: habitId });
    expect(calls).toContainEqual(["eq", "area_id", areaId]);
    expect(calls).toContainEqual([
      "insert",
      {
        user_id: userId,
        area_id: areaId,
        title: "Stretch",
        time_of_day: "07:30",
        day_type_ids: [gym],
        position: 3,
      },
    ]);
  });

  it("runs every day with no time unless told otherwise", async () => {
    const { db, calls } = fakeDb({ data: null });
    await addHabit({ userId, db }, { areaId, title: "Read", dayTypeIds: [] }).catch(() => {});
    expect(calls).toContainEqual([
      "insert",
      {
        user_id: userId,
        area_id: areaId,
        title: "Read",
        time_of_day: null,
        day_type_ids: null,
        position: 0,
      },
    ]);
  });

  it.each([
    { areaId, title: "" },
    { areaId, title: "Read", time: "7am" },
    { areaId, title: "Read", dayTypeIds: ["nope"] },
    { areaId: "nope", title: "Read" },
  ])("rejects %j", async (input) => {
    const { db, calls } = fakeDb({});
    await expect(addHabit({ userId, db }, input)).rejects.toThrow();
    expect(calls).toEqual([]);
  });
});

describe("updateHabit, setHabitArchived and reorderHabits", () => {
  const areaId = "10000000-0000-4000-8000-000000000002";
  const now = "2026-12-24T09:00:00.000Z";
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(now));
  });
  afterEach(() => vi.useRealTimers());

  it.each([
    [
      { habitId, title: " Walk " },
      { title: "Walk", area_id: undefined, time_of_day: undefined, day_type_ids: undefined },
    ],
    [
      { habitId, areaId, time: null, dayTypeIds: [] },
      { title: undefined, area_id: areaId, time_of_day: null, day_type_ids: null },
    ],
    [
      { habitId, time: "18:15" },
      { title: undefined, area_id: undefined, time_of_day: "18:15", day_type_ids: undefined },
    ],
  ])("updateHabit %j changes only the user's habit", async (input, change) => {
    const { db, calls } = fakeDb({});
    await updateHabit({ userId, db }, input);
    expect(calls).toEqual([
      ["from", "habits"],
      ["update", change],
      ["eq", "user_id", userId],
      ["eq", "id", habitId],
    ]);
  });

  it("refuses an update with nothing to change", async () => {
    const { db, calls } = fakeDb({});
    await expect(updateHabit({ userId, db }, { habitId })).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it.each([
    [true, now],
    [false, null],
  ])("setHabitArchived(%s)", async (archived, archived_at) => {
    const { db, calls } = fakeDb({});
    await setHabitArchived({ userId, db }, { habitId, archived });
    expect(calls).toEqual([
      ["from", "habits"],
      ["update", { archived_at }],
      ["eq", "user_id", userId],
      ["eq", "id", habitId],
    ]);
  });

  it("reorderHabits gives each habit its place", async () => {
    const other = "30000000-0000-4000-8000-000000000002";
    const { db, calls } = fakeDb({});
    await reorderHabits({ userId, db }, { ids: [other, habitId] });
    expect(calls.filter((c) => c[0] === "update")).toEqual([
      ["update", { position: 0 }],
      ["update", { position: 1 }],
    ]);
    expect(calls.filter((c) => c[0] === "eq" && c[1] === "id")).toEqual([
      ["eq", "id", other],
      ["eq", "id", habitId],
    ]);
  });

  it("reports a database error", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(reorderHabits({ userId, db }, { ids: [habitId] })).rejects.toThrow(
      "reorderHabits failed: boom",
    );
  });
});
