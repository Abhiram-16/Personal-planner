import { describe, expect, it } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import { getProgress, saveDayProgress } from "@/server/domain/progress";

const userId = "00000000-0000-4000-8000-00000000000a";
const area = "10000000-0000-4000-8000-000000000001";

/** One area with two habits (one done) and two tasks (one done, one with no area). */
function plannerTables(days: { data?: unknown; error?: { message: string } } = { data: null }) {
  return {
    areas: { data: [{ id: area, name: "Body", color: "#ff6a3d" }] },
    habits: {
      data: [
        { id: "h1", area_id: area, title: "Stretch", time_of_day: null, day_type_ids: null },
        { id: "h2", area_id: area, title: "Walk", time_of_day: null, day_type_ids: null },
      ],
    },
    habit_checks: { data: [{ habit_id: "h1" }] },
    tasks: {
      data: [
        { id: "t1", area_id: area, title: "Call", time: null, done_at: "2026-12-19T10:00:00Z" },
        { id: "t2", area_id: null, title: "Post", time: null, done_at: null },
      ],
    },
    days,
    day_types: { data: [] },
  };
}

describe("saveDayProgress", () => {
  it("counts the day and saves it on the user's own row", async () => {
    const { db, byTable } = fakeDb({}, plannerTables());

    const saved = await saveDayProgress({ userId, db }, { date: "2026-12-19" });

    expect(saved).toEqual({ date: "2026-12-19", done: 2, total: 4 });
    const counts = { done_count: 2, total_count: 4 };
    expect(byTable.days).toContainEqual([
      "upsert",
      { user_id: userId, date: "2026-12-19", ...counts },
      { onConflict: "user_id,date", ignoreDuplicates: true },
    ]);
    const update = byTable.days!.findIndex((call) => call[0] === "update");
    expect(byTable.days!.slice(update)).toEqual([
      ["update", counts],
      ["eq", "user_id", userId],
      ["eq", "date", "2026-12-19"],
    ]);
  });

  it("rejects a bad date before touching the database", async () => {
    const { db, calls } = fakeDb({});
    await expect(saveDayProgress({ userId, db }, { date: "19/12/2026" })).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("throws when saving fails", async () => {
    const { db } = fakeDb({}, plannerTables({ error: { message: "boom" } }));
    await expect(saveDayProgress({ userId, db }, { date: "2026-12-19" })).rejects.toThrow("boom");
  });
});

describe("getProgress", () => {
  it("reads the user's saved counts for the range, oldest first", async () => {
    const { db, calls } = fakeDb({
      data: [
        { date: "2026-12-18", done_count: 4, total_count: 5 },
        { date: "2026-12-19", done_count: 0, total_count: 3 },
      ],
    });

    const days = await getProgress({ userId, db }, { from: "2026-12-14", to: "2026-12-20" });

    expect(days).toEqual([
      { date: "2026-12-18", done: 4, total: 5 },
      { date: "2026-12-19", done: 0, total: 3 },
    ]);
    expect(calls).toEqual([
      ["from", "days"],
      ["select", "date, done_count, total_count"],
      ["eq", "user_id", userId],
      ["gte", "date", "2026-12-14"],
      ["lte", "date", "2026-12-20"],
      ["order", "date"],
    ]);
  });

  it.each([
    { from: "2026-12-20", to: "2026-12-14" },
    { from: "2026-12-14", to: "soon" },
  ])("rejects a bad range %j", async (input) => {
    const { db, calls } = fakeDb({});
    await expect(getProgress({ userId, db }, input)).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("throws when the read fails", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(
      getProgress({ userId, db }, { from: "2026-12-14", to: "2026-12-20" }),
    ).rejects.toThrow("getProgress failed: boom");
  });
});
