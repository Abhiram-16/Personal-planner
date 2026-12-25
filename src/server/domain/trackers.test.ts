import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import {
  addTracker,
  getTrackers,
  removeTracker,
  restoreTracker,
  setTrackerValue,
} from "@/server/domain/trackers";

const userId = "00000000-0000-4000-8000-00000000000a";
const yoga = "50000000-0000-4000-8000-000000000001";
const water = "50000000-0000-4000-8000-000000000002";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-20T09:00:00.000Z"));
});
afterEach(() => vi.useRealTimers());

describe("getTrackers", () => {
  it("lists started trackers with their day number and that day's value", async () => {
    const { db, byTable } = fakeDb(
      {},
      {
        trackers: {
          data: [
            { id: yoga, name: "Yoga", kind: "check", unit: null, start_date: "2026-11-01" },
            { id: water, name: "Water", kind: "counter", unit: "litres", start_date: "2026-12-20" },
          ],
        },
        tracker_logs: { data: [{ tracker_id: water, value: 1.5 }] },
      },
    );

    const trackers = await getTrackers({ userId, db }, { date: "2026-12-20" });

    expect(trackers).toEqual([
      {
        id: yoga,
        name: "Yoga",
        kind: "check",
        unit: null,
        startDate: "2026-11-01",
        dayNumber: 50,
        value: 0,
      },
      {
        id: water,
        name: "Water",
        kind: "counter",
        unit: "litres",
        startDate: "2026-12-20",
        dayNumber: 1,
        value: 1.5,
      },
    ]);
    expect(byTable.trackers).toEqual(
      expect.arrayContaining([
        ["eq", "user_id", userId],
        ["is", "archived_at", null],
        ["is", "deleted_at", null],
        ["lte", "start_date", "2026-12-20"],
      ]),
    );
    expect(byTable.tracker_logs).toEqual(
      expect.arrayContaining([
        ["eq", "user_id", userId],
        ["eq", "date", "2026-12-20"],
      ]),
    );
  });

  it("throws when a read fails", async () => {
    const { db } = fakeDb({ data: [] }, { tracker_logs: { error: { message: "boom" } } });
    await expect(getTrackers({ userId, db }, { date: "2026-12-20" })).rejects.toThrow(
      "getTrackers failed: boom",
    );
  });
});

describe("addTracker", () => {
  it("adds a trimmed counter with its unit", async () => {
    const { db, calls } = fakeDb({ data: { id: water } });
    await expect(
      addTracker(
        { userId, db },
        { name: " Water ", kind: "counter", unit: " litres ", startDate: "2026-12-20" },
      ),
    ).resolves.toEqual({ id: water });
    expect(calls).toContainEqual([
      "insert",
      { user_id: userId, name: "Water", kind: "counter", unit: "litres", start_date: "2026-12-20" },
    ]);
  });

  it("drops a unit on a check tracker", async () => {
    const { db, calls } = fakeDb({ data: { id: yoga } });
    await addTracker(
      { userId, db },
      { name: "Yoga", kind: "check", unit: "sessions", startDate: "2026-11-01" },
    );
    expect(calls).toContainEqual([
      "insert",
      { user_id: userId, name: "Yoga", kind: "check", unit: null, start_date: "2026-11-01" },
    ]);
  });

  it.each([
    { name: "", kind: "check", startDate: "2026-12-20" },
    { name: "x".repeat(61), kind: "check", startDate: "2026-12-20" },
    { name: "Run", kind: "timer", startDate: "2026-12-20" },
    { name: "Run", kind: "check", startDate: "someday" },
  ])("rejects bad input %j", async (input) => {
    const { db, calls } = fakeDb({});
    await expect(addTracker({ userId, db }, input)).rejects.toThrow();
    expect(calls).toEqual([]);
  });
});

describe("setTrackerValue", () => {
  const where = [
    ["eq", "user_id", userId],
    ["eq", "tracker_id", water],
    ["eq", "date", "2026-12-20"],
  ];

  it("adds the day's row if needed, then sets the value", async () => {
    const { db, calls } = fakeDb({});
    await setTrackerValue({ userId, db }, { trackerId: water, date: "2026-12-20", value: 2.5 });
    expect(calls).toEqual([
      ["from", "tracker_logs"],
      [
        "upsert",
        { user_id: userId, tracker_id: water, date: "2026-12-20", value: 2.5 },
        { onConflict: "user_id,tracker_id,date", ignoreDuplicates: true },
      ],
      ["from", "tracker_logs"],
      ["update", { value: 2.5 }],
      ...where,
    ]);
  });

  it("clears the day by deleting the row at zero", async () => {
    const { db, calls } = fakeDb({});
    await setTrackerValue({ userId, db }, { trackerId: water, date: "2026-12-20", value: 0 });
    expect(calls).toEqual([["from", "tracker_logs"], ["delete"], ...where]);
  });

  it.each([-1, 1.234, 1_000_000])("rejects the value %d", async (value) => {
    const { db, calls } = fakeDb({});
    await expect(
      setTrackerValue({ userId, db }, { trackerId: water, date: "2026-12-20", value }),
    ).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("throws when the write fails", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(
      setTrackerValue({ userId, db }, { trackerId: water, date: "2026-12-20", value: 1 }),
    ).rejects.toThrow("setTrackerValue failed: boom");
  });
});

describe("removeTracker and restoreTracker", () => {
  it("soft-deletes and restores only the user's tracker", async () => {
    const removed = fakeDb({});
    await removeTracker({ userId, db: removed.db }, { trackerId: yoga });
    expect(removed.calls).toEqual([
      ["from", "trackers"],
      ["update", { deleted_at: "2026-12-20T09:00:00.000Z" }],
      ["eq", "user_id", userId],
      ["eq", "id", yoga],
    ]);

    const restored = fakeDb({});
    await restoreTracker({ userId, db: restored.db }, { trackerId: yoga });
    expect(restored.calls).toContainEqual(["update", { deleted_at: null }]);
  });

  it("rejects a bad id", async () => {
    const { db, calls } = fakeDb({});
    await expect(removeTracker({ userId, db }, { trackerId: "yoga" })).rejects.toThrow();
    expect(calls).toEqual([]);
  });
});
