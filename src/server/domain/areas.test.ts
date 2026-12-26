import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addArea,
  getAreaSettings,
  listAreas,
  reorderAreas,
  setAreaArchived,
  updateArea,
} from "@/server/domain/areas";
import { fakeDb } from "@/server/domain/fake-db";

const userId = "00000000-0000-4000-8000-00000000000a";
const body = "10000000-0000-4000-8000-000000000001";
const mind = "10000000-0000-4000-8000-000000000002";
const gone = "10000000-0000-4000-8000-000000000009";
const gym = "20000000-0000-4000-8000-000000000001";
const habit = "30000000-0000-4000-8000-000000000001";
const now = "2026-12-24T09:00:00.000Z";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(now));
});
afterEach(() => vi.useRealTimers());

describe("getAreaSettings", () => {
  it("groups every area's habits, archived ones included", async () => {
    const { db, byTable } = fakeDb(
      {},
      {
        areas: {
          data: [
            { id: body, name: "Body", color: "#ff6a3d", archived_at: null },
            { id: mind, name: "Mind", color: "#7a5af5", archived_at: now },
          ],
        },
        habits: {
          data: [
            {
              id: habit,
              area_id: body,
              title: "Gym",
              time_of_day: "07:00:00",
              day_type_ids: [gym],
              archived_at: null,
            },
            {
              id: "30000000-0000-4000-8000-000000000002",
              area_id: mind,
              title: "Read",
              time_of_day: null,
              day_type_ids: null,
              archived_at: now,
            },
            // An area that was removed: its habits are left out.
            {
              id: "30000000-0000-4000-8000-000000000003",
              area_id: gone,
              title: "Lost",
              time_of_day: null,
              day_type_ids: null,
              archived_at: null,
            },
          ],
        },
        day_types: { data: [{ id: gym, name: "Gym day", color: "#ff6a3d" }] },
      },
    );
    const settings = await getAreaSettings({ userId, db });
    expect(settings).toEqual({
      areas: [
        {
          id: body,
          name: "Body",
          color: "#ff6a3d",
          archived: false,
          habits: [
            {
              id: habit,
              areaId: body,
              title: "Gym",
              time: "07:00",
              dayTypeIds: [gym],
              archived: false,
            },
          ],
        },
        {
          id: mind,
          name: "Mind",
          color: "#7a5af5",
          archived: true,
          habits: [
            {
              id: "30000000-0000-4000-8000-000000000002",
              areaId: mind,
              title: "Read",
              time: null,
              dayTypeIds: null,
              archived: true,
            },
          ],
        },
      ],
      dayTypes: [{ id: gym, name: "Gym day", color: "#ff6a3d" }],
    });
    for (const table of ["areas", "habits", "day_types"]) {
      expect(byTable[table]).toContainEqual(["eq", "user_id", userId]);
      expect(byTable[table]).toContainEqual(["is", "deleted_at", null]);
    }
  });

  it("reports a database error", async () => {
    const { db } = fakeDb({}, { habits: { error: { message: "boom" } } });
    await expect(getAreaSettings({ userId, db })).rejects.toThrow("getAreaSettings failed: boom");
  });
});

describe("listAreas", () => {
  it("lists the user's open areas in order", async () => {
    const rows = [{ id: body, name: "Body", color: "#ff6a3d" }];
    const { db, calls } = fakeDb({ data: rows });
    await expect(listAreas({ userId, db })).resolves.toEqual(rows);
    expect(calls).toEqual([
      ["from", "areas"],
      ["select", "id, name, color"],
      ["eq", "user_id", userId],
      ["is", "archived_at", null],
      ["is", "deleted_at", null],
      ["order", "position"],
      ["order", "created_at"],
    ]);
  });
});

describe("addArea", () => {
  it("adds a trimmed area after the last one", async () => {
    const { db, calls } = fakeDb({ data: { id: body, position: 6 } });
    await expect(addArea({ userId, db }, { name: "  Faith ", color: "#4c9a2a" })).resolves.toEqual({
      id: body,
    });
    expect(calls).toContainEqual([
      "insert",
      { user_id: userId, name: "Faith", color: "#4c9a2a", position: 7 },
    ]);
  });

  it("puts the first area at position 0", async () => {
    const { db, calls } = fakeDb({ data: null });
    await addArea({ userId, db }, { name: "Body", color: "#ff6a3d" }).catch(() => {});
    expect(calls).toContainEqual([
      "insert",
      { user_id: userId, name: "Body", color: "#ff6a3d", position: 0 },
    ]);
  });

  it.each([
    { name: "", color: "#ff6a3d" },
    { name: "x".repeat(61), color: "#ff6a3d" },
    { name: "Body", color: "#123456" },
    { name: "Body", color: "red" },
  ])("rejects %j", async (input) => {
    const { db, calls } = fakeDb({});
    await expect(addArea({ userId, db }, input)).rejects.toThrow();
    expect(calls).toEqual([]);
  });
});

describe("updateArea and setAreaArchived", () => {
  it.each([
    [() => updateArea, { areaId: body, name: " Health " }, { name: "Health", color: undefined }],
    [() => updateArea, { areaId: body, color: "#2f7fd8" }, { name: undefined, color: "#2f7fd8" }],
    [() => setAreaArchived, { areaId: body, archived: true }, { archived_at: now }],
    [() => setAreaArchived, { areaId: body, archived: false }, { archived_at: null }],
  ] as const)("changes only the user's area (%#)", async (pick, input, change) => {
    const { db, calls } = fakeDb({});
    await pick()({ userId, db }, input);
    expect(calls).toEqual([
      ["from", "areas"],
      ["update", change],
      ["eq", "user_id", userId],
      ["eq", "id", body],
    ]);
  });

  it.each([{ areaId: body }, { areaId: body, color: "#000000" }, { areaId: "x", name: "A" }])(
    "rejects %j",
    async (input) => {
      const { db, calls } = fakeDb({});
      await expect(updateArea({ userId, db }, input)).rejects.toThrow();
      expect(calls).toEqual([]);
    },
  );

  it("reports a database error", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(setAreaArchived({ userId, db }, { areaId: body, archived: true })).rejects.toThrow(
      "setAreaArchived failed: boom",
    );
  });
});

describe("reorderAreas", () => {
  it("gives each area its place in the list", async () => {
    const { db, calls } = fakeDb({});
    await reorderAreas({ userId, db }, { ids: [mind, body] });
    expect(calls).toEqual([
      ["from", "areas"],
      ["update", { position: 0 }],
      ["eq", "user_id", userId],
      ["eq", "id", mind],
      ["from", "areas"],
      ["update", { position: 1 }],
      ["eq", "user_id", userId],
      ["eq", "id", body],
    ]);
  });

  it.each([[], [body, body], ["nope"]])("rejects the order %j", async (...ids) => {
    const { db, calls } = fakeDb({});
    await expect(reorderAreas({ userId, db }, { ids: ids[0] })).rejects.toThrow();
    expect(calls).toEqual([]);
  });
});
