import { describe, expect, it } from "vitest";
import type { AreaSettings } from "@/server/domain/areas";
import { applySettingsChange, inOrder, moved } from "./settings-changes";

const habit = (id: string, areaId: string) => ({
  id,
  areaId,
  title: id,
  time: null,
  dayTypeIds: null,
  archived: false,
});

const settings: AreaSettings = {
  dayTypes: [],
  areas: [
    {
      id: "a",
      name: "Body",
      color: "#ff6a3d",
      archived: false,
      habits: [habit("h1", "a"), habit("h2", "a")],
    },
    { id: "b", name: "Mind", color: "#7a5af5", archived: false, habits: [habit("h3", "b")] },
  ],
};

const habitIds = (s: AreaSettings) => s.areas.map((a) => a.habits.map((h) => h.id));

describe("moved and inOrder", () => {
  it("moves an id one place, or says it can't", () => {
    const list = [{ id: "x" }, { id: "y" }, { id: "z" }];
    expect(moved(list, "y", -1)).toEqual(["y", "x", "z"]);
    expect(moved(list, "y", 1)).toEqual(["x", "z", "y"]);
    expect(moved(list, "x", -1)).toBeNull();
    expect(moved(list, "z", 1)).toBeNull();
    expect(moved(list, "nope", 1)).toBeNull();
  });

  it("sorts by the given ids, keeping unnamed ones last", () => {
    const list = [{ id: "x" }, { id: "y" }, { id: "z" }];
    expect(inOrder(list, ["z", "x"]).map((i) => i.id)).toEqual(["z", "x", "y"]);
  });
});

describe("applySettingsChange", () => {
  it("renames, recolours and archives an area", () => {
    const next = applySettingsChange(settings, {
      type: "area",
      areaId: "b",
      name: "Head",
      archived: true,
    });
    expect(next.areas[1]).toMatchObject({ name: "Head", color: "#7a5af5", archived: true });
    expect(settings.areas[1]!.name).toBe("Mind");
  });

  it("reorders areas and habits", () => {
    expect(
      applySettingsChange(settings, { type: "areas-order", ids: ["b", "a"] }).areas.map(
        (a) => a.id,
      ),
    ).toEqual(["b", "a"]);
    expect(
      habitIds(
        applySettingsChange(settings, { type: "habits-order", areaId: "a", ids: ["h2", "h1"] }),
      ),
    ).toEqual([["h2", "h1"], ["h3"]]);
  });

  it("edits a habit in place", () => {
    const next = applySettingsChange(settings, {
      type: "habit",
      habitId: "h1",
      title: "Walk",
      time: "07:00",
    });
    expect(next.areas[0]!.habits[0]).toMatchObject({ id: "h1", title: "Walk", time: "07:00" });
    expect(habitIds(next)).toEqual([["h1", "h2"], ["h3"]]);
  });

  it("moves a habit to the end of another area", () => {
    const next = applySettingsChange(settings, { type: "habit", habitId: "h1", areaId: "b" });
    expect(habitIds(next)).toEqual([["h2"], ["h3", "h1"]]);
    expect(next.areas[1]!.habits[1]!.areaId).toBe("b");
  });

  it("ignores an unknown habit", () => {
    expect(applySettingsChange(settings, { type: "habit", habitId: "zz", title: "x" })).toBe(
      settings,
    );
  });
});
