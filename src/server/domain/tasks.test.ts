import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import { addTask, removeTask, restoreTask, toggleTask } from "@/server/domain/tasks";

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
      ["insert", { user_id: userId, area_id: areaId, date: "2026-12-18", title: "Call the bank" }],
      ["select", "id, area_id, title, time, done_at"],
      ["single"],
    ]);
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
