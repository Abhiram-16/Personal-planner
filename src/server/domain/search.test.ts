import { describe, expect, it } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import { search } from "@/server/domain/search";

const userId = "00000000-0000-4000-8000-00000000000a";
const taskId = "40000000-0000-4000-8000-000000000001";
const habitId = "30000000-0000-4000-8000-000000000001";

describe("search", () => {
  it("finds the user's habits, tasks, wins and notes, newest first", async () => {
    const { db, byTable } = fakeDb(
      {},
      {
        habits: {
          data: [{ id: habitId, title: "Gym three times a week", archived_at: null }],
        },
        tasks: {
          data: [
            { id: taskId, title: "Gym bag", date: "2026-12-20", done_at: null, carry_over: true },
          ],
        },
        days: { data: [{ date: "2026-12-21", win: "Hit the gym", note: "gym then work" }] },
      },
    );
    const results = await search({ userId, db }, { query: "  Gym " });
    expect(results.habits).toEqual([
      { id: habitId, title: "Gym three times a week", archived: false },
    ]);
    expect(byTable.habits).toContainEqual(["eq", "user_id", userId]);
    expect(byTable.habits).toContainEqual(["is", "deleted_at", null]);
    expect(byTable.habits).toContainEqual(["ilike", "title", "%Gym%"]);
    expect(results.tasks).toEqual([
      { id: taskId, title: "Gym bag", date: "2026-12-20", done: false, reminder: true },
    ]);
    // Both day queries get the same fake row; the win comes before the note.
    expect(results.journal).toEqual([
      { date: "2026-12-21", field: "win", text: "Hit the gym" },
      { date: "2026-12-21", field: "note", text: "gym then work" },
    ]);
    expect(byTable.tasks).toContainEqual(["eq", "user_id", userId]);
    expect(byTable.tasks).toContainEqual(["is", "deleted_at", null]);
    expect(byTable.tasks).toContainEqual(["ilike", "title", "%Gym%"]);
    expect(byTable.days).toContainEqual(["ilike", "win", "%Gym%"]);
    expect(byTable.days).toContainEqual(["ilike", "note", "%Gym%"]);
    expect(byTable.days?.filter((c) => c[0] === "eq")).toEqual([
      ["eq", "user_id", userId],
      ["eq", "user_id", userId],
    ]);
  });

  it("matches wildcards as typed", async () => {
    const { db, byTable } = fakeDb({ data: [] });
    await search({ userId, db }, { query: "100%" });
    expect(byTable.tasks).toContainEqual(["ilike", "title", "%100\\%%"]);
  });

  it.each(["", "a", "x".repeat(101)])("rejects the query %j", async (query) => {
    const { db, calls } = fakeDb({});
    await expect(search({ userId, db }, { query })).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("reports a database error", async () => {
    const { db } = fakeDb({}, { days: { error: { message: "boom" } } });
    await expect(search({ userId, db }, { query: "gym" })).rejects.toThrow("search failed: boom");
  });
});
