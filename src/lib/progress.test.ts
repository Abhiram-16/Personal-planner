import { describe, expect, it } from "vitest";
import { nextStep, percent, progressMessage } from "@/lib/progress";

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
