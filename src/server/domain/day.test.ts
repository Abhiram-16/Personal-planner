import { describe, expect, it } from "vitest";
import { buildDay, getDay, habitRunsOn } from "@/server/domain/day";
import { fakeDb } from "@/server/domain/fake-db";

const userId = "00000000-0000-4000-8000-00000000000a";
const body = "10000000-0000-4000-8000-000000000001";
const mind = "10000000-0000-4000-8000-000000000002";
const gymDay = "20000000-0000-4000-8000-000000000001";
const restDay = "20000000-0000-4000-8000-000000000002";

const areas = [
  { id: body, name: "Body", color: "#ff6a3d" },
  { id: mind, name: "Mind", color: "#7a5af5" },
];
const habit = (id: string, area_id: string, day_type_ids: string[] | null = null) => ({
  id,
  area_id,
  title: `Habit ${id}`,
  time_of_day: null,
  day_type_ids,
});

describe("habitRunsOn", () => {
  it("runs a habit with no day types every day", () => {
    expect(habitRunsOn({ day_type_ids: null }, null)).toBe(true);
    expect(habitRunsOn({ day_type_ids: null }, gymDay)).toBe(true);
  });

  it("runs a day-type habit only on those days", () => {
    expect(habitRunsOn({ day_type_ids: [gymDay] }, gymDay)).toBe(true);
    expect(habitRunsOn({ day_type_ids: [gymDay] }, restDay)).toBe(false);
    expect(habitRunsOn({ day_type_ids: [gymDay] }, null)).toBe(false);
  });
});

describe("buildDay", () => {
  const base = {
    date: "2026-12-18",
    dayType: null,
    dayTypes: [],
    areas,
    habits: [],
    doneHabitIds: [],
    tasks: [],
  };

  it("keeps every area, even an empty one, in order", () => {
    const day = buildDay(base);
    expect(day.areas.map((a) => [a.name, a.items])).toEqual([
      ["Body", []],
      ["Mind", []],
    ]);
  });

  it("puts habits before tasks and marks what is done", () => {
    const day = buildDay({
      ...base,
      habits: [habit("h1", body), habit("h2", body)],
      doneHabitIds: ["h2"],
      tasks: [{ id: "t1", area_id: body, title: "Book physio", time: "09:30:00", done_at: null }],
    });
    expect(day.areas[0]?.items).toEqual([
      { id: "h1", kind: "habit", title: "Habit h1", time: null, done: false },
      { id: "h2", kind: "habit", title: "Habit h2", time: null, done: true },
      { id: "t1", kind: "task", title: "Book physio", time: "09:30", done: false },
    ]);
  });

  it("hides habits meant for other day types", () => {
    const day = buildDay({
      ...base,
      dayType: { id: restDay, name: "Rest day", color: "#1f9e8f" },
      habits: [habit("every", body), habit("gym", body, [gymDay])],
    });
    expect(day.areas[0]?.items.map((i) => i.id)).toEqual(["every"]);
  });

  it("keeps tasks whose area is gone, instead of losing them", () => {
    const day = buildDay({
      ...base,
      tasks: [
        { id: "t1", area_id: "gone", title: "Orphan", time: null, done_at: "2026-12-18T10:00:00Z" },
        { id: "t2", area_id: null, title: "No area", time: null, done_at: null },
      ],
    });
    expect(day.otherTasks.map((t) => [t.id, t.done])).toEqual([
      ["t1", true],
      ["t2", false],
    ]);
  });
});

describe("getDay", () => {
  it("reads only the user's rows for that date and builds the day", async () => {
    const { db, byTable } = fakeDb(
      {},
      {
        areas: { data: areas },
        habits: { data: [habit("h1", mind)] },
        habit_checks: { data: [{ habit_id: "h1" }] },
        tasks: { data: [] },
        days: { data: { day_type_id: gymDay } },
        day_types: {
          data: [
            { id: gymDay, name: "Gym day", color: "#ff6a3d", deleted_at: null },
            { id: restDay, name: "Rest day", color: "#1f9e8f", deleted_at: "2026-12-01T00:00:00Z" },
          ],
        },
      },
    );

    const day = await getDay({ userId, db }, { date: "2026-12-18" });

    expect(day.dayType).toEqual({ id: gymDay, name: "Gym day", color: "#ff6a3d" });
    // Removed day types drop out of the picker.
    expect(day.dayTypes).toEqual([{ id: gymDay, name: "Gym day", color: "#ff6a3d" }]);
    expect(day.areas[1]?.items).toEqual([
      { id: "h1", kind: "habit", title: "Habit h1", time: null, done: true },
    ]);
    for (const table of ["areas", "habits", "habit_checks", "tasks", "days", "day_types"]) {
      expect(byTable[table], table).toContainEqual(["eq", "user_id", userId]);
    }
    expect(byTable.habit_checks).toContainEqual(["eq", "date", "2026-12-18"]);
    expect(byTable.tasks).toContainEqual(["is", "deleted_at", null]);
    expect(byTable.tasks).toContainEqual(["eq", "carry_over", false]);
    expect(byTable.areas).toContainEqual(["is", "archived_at", null]);
  });

  it("keeps a day's label when its day type was removed", async () => {
    const { db } = fakeDb(
      { data: [] },
      {
        days: { data: { day_type_id: restDay } },
        day_types: {
          data: [{ id: restDay, name: "Rest day", color: "#1f9e8f", deleted_at: "2026-12-01" }],
        },
      },
    );
    const day = await getDay({ userId, db }, { date: "2026-12-18" });
    expect(day.dayType?.name).toBe("Rest day");
    expect(day.dayTypes).toEqual([]);
  });

  it("rejects a date that isn't YYYY-MM-DD", async () => {
    const { db } = fakeDb({ data: [] });
    await expect(getDay({ userId, db }, { date: "18/12/2026" })).rejects.toThrow();
  });

  it("throws when any query fails", async () => {
    const { db } = fakeDb({ data: [] }, { tasks: { error: { message: "boom" } } });
    await expect(getDay({ userId, db }, { date: "2026-12-18" })).rejects.toThrow(
      "getDay failed: boom",
    );
  });
});
