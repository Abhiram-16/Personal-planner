import { describe, expect, it } from "vitest";
import { setDayType } from "@/server/domain/days";
import { fakeDb } from "@/server/domain/fake-db";

const userId = "00000000-0000-4000-8000-00000000000a";
const gymDay = "20000000-0000-4000-8000-000000000001";

describe("setDayType", () => {
  it("adds the day if needed, then sets its day type on the user's own row", async () => {
    const { db, calls } = fakeDb({});
    await setDayType({ userId, db }, { date: "2026-12-19", dayTypeId: gymDay });
    expect(calls).toEqual([
      ["from", "days"],
      [
        "upsert",
        { user_id: userId, date: "2026-12-19", day_type_id: gymDay },
        { onConflict: "user_id,date", ignoreDuplicates: true },
      ],
      ["from", "days"],
      ["update", { day_type_id: gymDay }],
      ["eq", "user_id", userId],
      ["eq", "date", "2026-12-19"],
    ]);
  });

  it("clears the day type with null", async () => {
    const { db, calls } = fakeDb({});
    await setDayType({ userId, db }, { date: "2026-12-19", dayTypeId: null });
    expect(calls).toContainEqual(["update", { day_type_id: null }]);
  });

  it.each([
    { date: "2026-12-19", dayTypeId: "gym" },
    { date: "2026-12-19" },
    { date: "tomorrow", dayTypeId: null },
  ])("rejects bad input %j", async (input) => {
    const { db, calls } = fakeDb({});
    await expect(setDayType({ userId, db }, input)).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("throws when the write fails", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(
      setDayType({ userId, db }, { date: "2026-12-19", dayTypeId: gymDay }),
    ).rejects.toThrow("setDayType failed: boom");
  });
});
