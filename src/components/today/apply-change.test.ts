import { describe, expect, it } from "vitest";
import type { DayItem, DayView } from "@/server/domain/day";
import { allItems, applyChange, locate, OTHER, progress } from "./apply-change";

const item = (id: string, done = false): DayItem => ({
  id,
  kind: "task",
  title: id,
  time: null,
  done,
});

const day: DayView = {
  date: "2026-12-18",
  dayType: null,
  dayTypes: [],
  areas: [
    { id: "body", name: "Body", color: "#ff6a3d", items: [item("a"), item("b", true)] },
    { id: "mind", name: "Mind", color: "#7a5af5", items: [item("c")] },
  ],
  otherTasks: [item("z")],
};

const ids = (d: DayView) => [
  ...d.areas.map((a) => a.items.map((i) => i.id)),
  d.otherTasks.map((i) => i.id),
];

describe("applyChange", () => {
  it("ticks and unticks one item", () => {
    const next = applyChange(day, { type: "set-done", id: "a", done: true });
    expect(next.areas[0]?.items.map((i) => i.done)).toEqual([true, true]);
    expect(applyChange(next, { type: "set-done", id: "a", done: false })).toEqual(day);
  });

  it("adds an item to the end of its area", () => {
    const next = applyChange(day, { type: "add", areaId: "mind", item: item("new") });
    expect(ids(next)).toEqual([["a", "b"], ["c", "new"], ["z"]]);
  });

  it("removes an item wherever it is", () => {
    expect(ids(applyChange(day, { type: "remove", id: "b" }))).toEqual([["a"], ["c"], ["z"]]);
    expect(ids(applyChange(day, { type: "remove", id: "z" }))).toEqual([["a", "b"], ["c"], []]);
  });

  it("restores a removed item to the same place", () => {
    const removed = applyChange(day, { type: "remove", id: "a" });
    const back = applyChange(removed, {
      type: "restore",
      areaId: "body",
      item: item("a"),
      index: 0,
    });
    expect(back).toEqual(day);
  });

  it("does not restore an item twice", () => {
    const twice = applyChange(day, { type: "restore", areaId: "body", item: item("a"), index: 0 });
    expect(ids(twice)).toEqual(ids(day));
  });

  it("leaves the original day untouched", () => {
    const before = structuredClone(day);
    applyChange(day, { type: "remove", id: "a" });
    expect(day).toEqual(before);
  });
});

describe("applyChange set-day-type", () => {
  it("changes only the day's label", () => {
    const gym = { id: "gym", name: "Gym day", color: "#ff6a3d" };
    const next = applyChange(day, { type: "set-day-type", dayType: gym });
    expect(next.dayType).toEqual(gym);
    expect(next.areas).toBe(day.areas);
    expect(applyChange(next, { type: "set-day-type", dayType: null }).dayType).toBeNull();
  });
});

describe("locate", () => {
  it("finds an item's area and position", () => {
    expect(locate(day, "b")).toEqual({ areaId: "body", index: 1 });
    expect(locate(day, "z")).toEqual({ areaId: null, index: 0 });
    expect(locate(day, "missing")).toBeNull();
  });
});

describe("progress", () => {
  it("counts done items", () => {
    expect(progress(day.areas[0]?.items ?? [])).toEqual({ done: 1, total: 2 });
    expect(progress([])).toEqual({ done: 0, total: 0 });
  });
});

describe("allItems", () => {
  it("lists every item in order with its area's name and colour", () => {
    expect(allItems(day).map((i) => [i.id, i.areaName, i.color])).toEqual([
      ["a", "Body", "#ff6a3d"],
      ["b", "Body", "#ff6a3d"],
      ["c", "Mind", "#7a5af5"],
      ["z", OTHER.name, OTHER.color],
    ]);
  });
});
