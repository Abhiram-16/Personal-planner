import { describe, expect, it } from "vitest";
import type { Reminder } from "@/server/domain/tasks";
import type { Tracker } from "@/server/domain/trackers";
import { applyReminderChange, applyTrackerChange, stepCounter } from "./card-changes";

const tracker = (id: string, value = 0): Tracker => ({
  id,
  name: id,
  kind: "counter",
  unit: null,
  startDate: "2026-12-01",
  dayNumber: 20,
  value,
});
const reminder = (id: string, done = false): Reminder => ({
  id,
  title: id,
  since: "2026-12-18",
  done,
});

describe("applyTrackerChange", () => {
  it("sets one tracker's value and removes a tracker", () => {
    const list = [tracker("a"), tracker("b", 2)];
    expect(
      applyTrackerChange(list, { type: "set", id: "b", value: 3 }).map((t) => t.value),
    ).toEqual([0, 3]);
    expect(applyTrackerChange(list, { type: "remove", id: "a" }).map((t) => t.id)).toEqual(["b"]);
    expect(list[1]!.value).toBe(2);
  });
});

describe("applyReminderChange", () => {
  const list = [reminder("a"), reminder("b")];

  it("ticks, adds and removes", () => {
    expect(applyReminderChange(list, { type: "set-done", id: "a", done: true })[0]!.done).toBe(
      true,
    );
    expect(
      applyReminderChange(list, { type: "add", reminder: reminder("c") }).map((r) => r.id),
    ).toEqual(["a", "b", "c"]);
    expect(applyReminderChange(list, { type: "remove", id: "a" }).map((r) => r.id)).toEqual(["b"]);
  });

  it("restores a removed reminder to its place, once", () => {
    const removed = applyReminderChange(list, { type: "remove", id: "a" });
    const back = applyReminderChange(removed, { type: "restore", reminder: list[0]!, index: 0 });
    expect(back.map((r) => r.id)).toEqual(["a", "b"]);
    expect(
      applyReminderChange(back, { type: "restore", reminder: list[0]!, index: 0 }).map((r) => r.id),
    ).toEqual(["a", "b"]);
  });
});

describe("stepCounter", () => {
  it("steps up and down without going below zero or drifting", () => {
    expect(stepCounter(0, 1)).toBe(1);
    expect(stepCounter(0.1, 0.2)).toBe(0.3);
    expect(stepCounter(0, -1)).toBe(0);
    expect(stepCounter(0.5, -1)).toBe(0);
  });
});
