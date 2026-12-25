import { describe, expect, it } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import { getJournal, saveJournal } from "@/server/domain/journal";

const userId = "00000000-0000-4000-8000-00000000000a";

describe("getJournal", () => {
  it("reads the user's win and notes for the day", async () => {
    const { db, calls } = fakeDb({ data: { win: "Ran 5k", note: null } });
    await expect(getJournal({ userId, db }, { date: "2026-12-20" })).resolves.toEqual({
      win: "Ran 5k",
      note: "",
    });
    expect(calls).toEqual([
      ["from", "days"],
      ["select", "win, note"],
      ["eq", "user_id", userId],
      ["eq", "date", "2026-12-20"],
      ["maybeSingle"],
    ]);
  });

  it("is empty for a day with no row", async () => {
    const { db } = fakeDb({ data: null });
    await expect(getJournal({ userId, db }, { date: "2026-12-20" })).resolves.toEqual({
      win: "",
      note: "",
    });
  });

  it("throws when the read fails", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(getJournal({ userId, db }, { date: "2026-12-20" })).rejects.toThrow(
      "getJournal failed: boom",
    );
  });
});

describe("saveJournal", () => {
  it("saves only the fields given, on the user's own day", async () => {
    const { db, calls } = fakeDb({});
    await saveJournal({ userId, db }, { date: "2026-12-20", win: "Ran 5k" });
    expect(calls).toEqual([
      ["from", "days"],
      [
        "upsert",
        { user_id: userId, date: "2026-12-20", win: "Ran 5k" },
        { onConflict: "user_id,date", ignoreDuplicates: true },
      ],
      ["from", "days"],
      ["update", { win: "Ran 5k" }],
      ["eq", "user_id", userId],
      ["eq", "date", "2026-12-20"],
    ]);
  });

  it("stores blank text as nothing", async () => {
    const { db, calls } = fakeDb({});
    await saveJournal({ userId, db }, { date: "2026-12-20", win: "  ", note: "" });
    expect(calls).toContainEqual(["update", { win: null, note: null }]);
  });

  it.each([
    { date: "2026-12-20" },
    { date: "2026-12-20", win: "x".repeat(501) },
    { date: "2026-12-20", note: "x".repeat(10_001) },
    { date: "yesterday", win: "Hi" },
  ])("rejects bad input", async (input) => {
    const { db, calls } = fakeDb({});
    await expect(saveJournal({ userId, db }, input)).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("throws when the write fails", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(saveJournal({ userId, db }, { date: "2026-12-20", note: "x" })).rejects.toThrow(
      "saveJournal failed: boom",
    );
  });
});
