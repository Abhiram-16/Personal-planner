import { describe, expect, it } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import { DEFAULT_APPEARANCE } from "@/lib/appearance";
import { getProfile, saveAppearance, setTimezone, toAppearance } from "@/server/domain/profile";

const userId = "00000000-0000-4000-8000-00000000000a";
const row = {
  display_name: null,
  timezone: "Asia/Kolkata",
  theme: "dark",
  palette: "lake",
  background: "mist",
  text_size: "l",
  sky_glow: "soft",
  custom_color: null,
};

describe("getProfile", () => {
  it("reads the user's own row and derives the first name", async () => {
    const { db, calls } = fakeDb({ data: { ...row, display_name: "Abhiram Gadapa" } });
    await expect(getProfile({ userId, db })).resolves.toEqual({
      displayName: "Abhiram Gadapa",
      firstName: "Abhiram",
      timezone: "Asia/Kolkata",
      appearance: {
        theme: "dark",
        palette: "lake",
        background: "mist",
        textSize: "l",
        glow: "soft",
        customColor: null,
      },
    });
    expect(calls).toEqual([
      ["from", "profiles"],
      [
        "select",
        "display_name, timezone, theme, palette, background, text_size, sky_glow, custom_color",
      ],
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

describe("toAppearance", () => {
  it("reads anything unknown as the default", () => {
    expect(
      toAppearance({
        theme: "sepia",
        palette: "neon",
        background: "black",
        text_size: "s",
        sky_glow: "max",
        custom_color: null,
      }),
    ).toEqual(DEFAULT_APPEARANCE);
  });
});

describe("saveAppearance", () => {
  it("saves only the given parts, on the user's own row", async () => {
    const { db, calls } = fakeDb({});
    await saveAppearance({ userId, db }, { background: "sage", textSize: "xl" });
    expect(calls).toEqual([
      ["from", "profiles"],
      [
        "update",
        {
          theme: undefined,
          palette: undefined,
          background: "sage",
          text_size: "xl",
          sky_glow: undefined,
          custom_color: undefined,
        },
      ],
      ["eq", "id", userId],
    ]);
  });

  it("saves a readable custom colour, lowercased", async () => {
    const { db, calls } = fakeDb({});
    await saveAppearance({ userId, db }, { palette: "custom", customColor: "#2F6B4A" });
    expect(calls[1]).toEqual([
      "update",
      expect.objectContaining({ palette: "custom", custom_color: "#2f6b4a" }),
    ]);
  });

  it.each([
    {},
    { theme: "sepia" },
    { palette: "neon" },
    { background: "black" },
    { textSize: "s" },
    { glow: "max" },
    { palette: "custom" },
    { palette: "custom", customColor: "#ffd27a" },
    { customColor: "red" },
  ])("refuses %j without touching the database", async (input) => {
    const { db, calls } = fakeDb({});
    await expect(saveAppearance({ userId, db }, input)).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("reports a database error", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(saveAppearance({ userId, db }, { glow: "off" })).rejects.toThrow(
      "saveAppearance failed: boom",
    );
  });
});
