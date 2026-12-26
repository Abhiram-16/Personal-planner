import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import {
  addReminder,
  addTask,
  getReminders,
  removeTask,
  restoreTask,
  toggleTask,
} from "@/server/domain/tasks";

const userId = "00000000-0000-4000-8000-00000000000a";
const areaId = "10000000-0000-4000-8000-000000000001";
const taskId = "40000000-0000-4000-8000-000000000001";
const now = "2026-12-18T09:15:00.000Z";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(now));
});
afterEach(() => vi.useRealTimers());

describe("addTask", () => {
  it("adds a trimmed task to the user's area and returns it", async () => {
    const { db, calls } = fakeDb({
      data: { id: taskId, area_id: areaId, title: "Call the bank", time: null, done_at: null },
    });
    await expect(
      addTask({ userId, db }, { areaId, date: "2026-12-18", title: "  Call the bank  " }),
    ).resolves.toEqual({
      id: taskId,
      kind: "task",
      title: "Call the bank",
      time: null,
      done: false,
    });
    expect(calls).toEqual([
      ["from", "tasks"],
      [
        "insert",
        {
          user_id: userId,
          area_id: areaId,
          date: "2026-12-18",
          title: "Call the bank",
          time: null,
        },
      ],
      ["select", "id, area_id, title, time, done_at"],
      ["single"],
    ]);
  });

  it("adds a task at a time", async () => {
    const { db, byTable } = fakeDb({
      data: { id: taskId, area_id: areaId, title: "Gym", time: "19:00:00", done_at: null },
    });
    const item = await addTask(
      { userId, db },
      { areaId, date: "2026-12-18", title: "Gym", time: "19:00" },
    );
    expect(item.time).toBe("19:00");
    expect(byTable.tasks?.[0]).toEqual([
      "insert",
      { user_id: userId, area_id: areaId, date: "2026-12-18", title: "Gym", time: "19:00" },
    ]);
  });

  it.each(["7pm", "24:00", "9:00"])("rejects the time %j", async (time) => {
    const { db, calls } = fakeDb({});
    await expect(
      addTask({ userId, db }, { areaId, date: "2026-12-18", title: "Gym", time }),
    ).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it.each(["", "   ", "x".repeat(501)])("rejects the title %j", async (title) => {
    const { db, calls } = fakeDb({});
    await expect(addTask({ userId, db }, { areaId, date: "2026-12-18", title })).rejects.toThrow();
    expect(calls).toEqual([]);
  });
});

describe("toggleTask, removeTask and restoreTask", () => {
  it.each([
    ["toggleTask done", () => toggleTask, { taskId, done: true }, { done_at: now }],
    ["toggleTask not done", () => toggleTask, { taskId, done: false }, { done_at: null }],
    ["removeTask", () => removeTask, { taskId }, { deleted_at: now }],
    ["restoreTask", () => restoreTask, { taskId }, { deleted_at: null }],
  ] as const)("%s changes only the user's task", async (_name, pick, input, change) => {
    const { db, calls } = fakeDb({});
    await pick()({ userId, db }, input);
    expect(calls).toEqual([
      ["from", "tasks"],
      ["update", change],
      ["eq", "user_id", userId],
      ["eq", "id", taskId],
    ]);
  });

  it("rejects a bad task id", async () => {
    const { db, calls } = fakeDb({});
    await expect(removeTask({ userId, db }, { taskId: "1; drop table" })).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("names the function when a write fails", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(toggleTask({ userId, db }, { taskId, done: true })).rejects.toThrow(
      "toggleTask failed: boom",
    );
  });
});

describe("addReminder", () => {
  it("adds a trimmed reminder with no area that carries over", async () => {
    const { db, calls } = fakeDb({ data: { id: taskId, title: "Renew gym", date: "2026-12-18" } });
    await expect(
      addReminder({ userId, db }, { date: "2026-12-18", title: " Renew gym " }),
    ).resolves.toEqual({ id: taskId, title: "Renew gym", since: "2026-12-18", done: false });
    expect(calls).toContainEqual([
      "insert",
      { user_id: userId, date: "2026-12-18", title: "Renew gym", carry_over: true },
    ]);
  });

  it("rejects an empty title", async () => {
    const { db, calls } = fakeDb({});
    await expect(addReminder({ userId, db }, { date: "2026-12-18", title: " " })).rejects.toThrow();
    expect(calls).toEqual([]);
  });
});

describe("getReminders", () => {
  const row = (id: string, date: string, done_at: string | null) => ({
    id,
    title: id,
    date,
    done_at,
  });

  it("shows open reminders, ones done that local day as done, and hides ones done before", async () => {
    const { db, calls } = fakeDb({
      data: [
        row("open", "2026-12-10", null),
        // 2026-12-17 23:30 in New York (UTC-5): done the day before, so hidden.
        row("done-before", "2026-12-10", "2026-12-18T04:30:00Z"),
        // 2026-12-18 10:00 in New York: done that day.
        row("done-today", "2026-12-15", "2026-12-18T15:00:00Z"),
        // Done on the 19th: on the 18th it was still open.
        row("done-later", "2026-12-12", "2026-12-19T15:00:00Z"),
      ],
    });

    const reminders = await getReminders(
      { userId, db },
      { date: "2026-12-18", timeZone: "America/New_York" },
    );

    expect(reminders).toEqual([
      { id: "open", title: "open", since: "2026-12-10", done: false },
      { id: "done-today", title: "done-today", since: "2026-12-15", done: true },
      { id: "done-later", title: "done-later", since: "2026-12-12", done: false },
    ]);
    expect(calls).toEqual(
      expect.arrayContaining([
        ["eq", "user_id", userId],
        ["eq", "carry_over", true],
        ["is", "deleted_at", null],
        ["lte", "date", "2026-12-18"],
        ["or", "done_at.is.null,done_at.gte.2026-12-16T00:00:00Z"],
      ]),
    );
  });

  it.each([
    { date: "2026-12-18", timeZone: "Mars/Base" },
    { date: "18-12-2026", timeZone: "UTC" },
  ])("rejects bad input %j", async (input) => {
    const { db, calls } = fakeDb({});
    await expect(getReminders({ userId, db }, input)).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("throws when the read fails", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(
      getReminders({ userId, db }, { date: "2026-12-18", timeZone: "UTC" }),
    ).rejects.toThrow("getReminders failed: boom");
  });
});
