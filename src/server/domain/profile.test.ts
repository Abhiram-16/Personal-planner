import { describe, expect, it } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import { getProfile, setTimezone } from "@/server/domain/profile";

const userId = "00000000-0000-4000-8000-00000000000a";

describe("getProfile", () => {
  it("reads the user's own row and derives the first name", async () => {
    const { db, calls } = fakeDb({
      data: { display_name: "Abhiram Gadapa", timezone: "Asia/Kolkata" },
    });
    await expect(getProfile({ userId, db })).resolves.toEqual({
      displayName: "Abhiram Gadapa",
      firstName: "Abhiram",
      timezone: "Asia/Kolkata",
    });
    expect(calls).toEqual([
      ["from", "profiles"],
      ["select", "display_name, timezone"],
      ["eq", "id", userId],
      ["single"],
    ]);
  });

  it("throws when the query fails", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(getProfile({ userId, db })).rejects.toThrow("getProfile failed: boom");
  });
});

describe("setTimezone", () => {
  it("updates only the user's own row", async () => {
    const { db, calls } = fakeDb({});
    await setTimezone({ userId, db }, { timezone: "Asia/Kolkata" });
    expect(calls).toEqual([
      ["from", "profiles"],
      ["update", { timezone: "Asia/Kolkata" }],
      ["eq", "id", userId],
    ]);
  });

  it("rejects an unknown time zone without touching the database", async () => {
    const { db, calls } = fakeDb({});
    await expect(setTimezone({ userId, db }, { timezone: "Mars/Olympus" })).rejects.toThrow();
    expect(calls).toEqual([]);
  });
});
