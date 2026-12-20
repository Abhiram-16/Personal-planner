import { describe, expect, it } from "vitest";
import {
  daySummary,
  nextStep,
  nowIndex,
  percent,
  progressMessage,
  schedule,
  upNext,
} from "@/lib/progress";

describe("progressMessage", () => {
  it.each([
    [0, 0, "Add a habit or task to start your climb."],
    [0, 10, "Base camp. Pick one small step."],
    [1, 10, "On the trail."],
    [5, 10, "Past halfway. Steady pace."],
    [8, 10, "Summit day secured. Keep going."],
    [10, 10, "Summit reached. Well climbed."],
  ])("%i of %i", (done, total, message) => {
    expect(progressMessage(done, total)).toBe(message);
  });
});

describe("percent", () => {
  it("rounds, but only shows 100 when everything is done", () => {
    expect(percent(0, 0)).toBe(0);
    expect(percent(1, 3)).toBe(33);
    expect(percent(199, 200)).toBe(99);
    expect(percent(3, 3)).toBe(100);
  });
});

describe("nextStep", () => {
  const item = (id: string, time: string | null, done = false) => ({ id, time, done });

  it("picks the next timed item that isn't past", () => {
    const items = [item("gym", "07:00"), item("call", "17:30"), item("read", null)];
    expect(nextStep(items, "09:00")?.id).toBe("call");
  });

  it("falls back to the first open untimed item", () => {
    const items = [item("gym", "07:00"), item("water", null, true), item("read", null)];
    expect(nextStep(items, "09:00")?.id).toBe("read");
  });

  it("then to the earliest overdue timed item", () => {
    const items = [item("late", "08:00"), item("later", "07:00"), item("read", null, true)];
    expect(nextStep(items, "09:00")?.id).toBe("later");
  });

  it("returns null when everything is done", () => {
    expect(nextStep([item("a", null, true)], "09:00")).toBeNull();
  });
});

describe("upNext", () => {
  const item = (id: string, time: string | null, done = false) => ({ id, time, done });

  it("orders ahead, then untimed, then overdue, and skips done items", () => {
    const items = [
      item("read", null),
      item("call", "17:30"),
      item("gym", "07:00"),
      item("lunch", "12:00"),
      item("water", null, true),
      item("walk", "08:00"),
    ];
    expect(upNext(items, "11:00").map((i) => i.id)).toEqual([
      "lunch",
      "call",
      "read",
      "gym",
      "walk",
    ]);
  });

  it("counts an item at this very minute as ahead", () => {
    expect(upNext([item("now", "09:00")], "09:00").map((i) => i.id)).toEqual(["now"]);
  });
});

describe("daySummary", () => {
  const item = (time: string | null, done = false) => ({ time, done });

  it("says what is left and how the climb is going", () => {
    expect(daySummary([item("07:00"), item(null), item(null, true)])).toBe(
      "2 steps left, 1 at a set time. On the trail.",
    );
  });

  it("uses the singular and skips the timed part when nothing is timed", () => {
    expect(daySummary([item(null), item(null, true)])).toBe(
      "1 step left. Past halfway. Steady pace.",
    );
  });

  it("falls back to the progress message for an empty or finished day", () => {
    expect(daySummary([])).toBe("Add a habit or task to start your climb.");
    expect(daySummary([item(null, true)])).toBe("Summit reached. Well climbed.");
  });
});

describe("schedule", () => {
  it("keeps only timed items, earliest first, done ones included", () => {
    const items = [
      { id: "read", time: null, done: false },
      { id: "call", time: "17:30", done: false },
      { id: "gym", time: "07:00", done: true },
    ];
    expect(schedule(items).map((i) => i.id)).toEqual(["gym", "call"]);
  });
});

describe("nowIndex", () => {
  const slots = [{ time: "07:00" }, { time: "12:00" }, { time: "18:00" }];

  it("sits before the first item not yet past", () => {
    expect(nowIndex(slots, "06:00")).toBe(0);
    expect(nowIndex(slots, "12:00")).toBe(1);
    expect(nowIndex(slots, "13:15")).toBe(2);
  });

  it("goes last when everything is past", () => {
    expect(nowIndex(slots, "23:00")).toBe(3);
    expect(nowIndex([], "09:00")).toBe(0);
  });
});
