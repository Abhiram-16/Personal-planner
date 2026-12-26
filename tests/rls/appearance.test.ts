import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser } from "./db";

const alice = "00000000-0000-4000-8000-00000000000a";
const bob = "00000000-0000-4000-8000-00000000000b";

describe.each([
  ["on", true],
  ["off", false],
])("profile appearance (auto grant %s)", (_label, autoGrant) => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb({ autoGrant });
    await createUser(db, alice, "Alice Example");
    await createUser(db, bob, "Bob Example");
  });

  it("starts every user on the default look", async () => {
    const { rows } = await db.query(
      "select theme, palette, background, text_size, sky_glow, custom_color from public.profiles where id = $1",
      [alice],
    );
    expect(rows).toEqual([
      {
        theme: "system",
        palette: "ember",
        background: "stone",
        text_size: "m",
        sky_glow: "normal",
        custom_color: null,
      },
    ]);
  });

  it("lets a user change their own look", async () => {
    const row = await asUser(db, alice, async (tx) => {
      await tx.query(
        `update public.profiles set theme = 'dark', palette = 'custom', custom_color = '#2f6b4a',
           background = 'mist', text_size = 'xl', sky_glow = 'off' where id = $1`,
        [alice],
      );
      return (
        await tx.query(
          "select theme, palette, custom_color, background, text_size, sky_glow from public.profiles where id = $1",
          [alice],
        )
      ).rows[0];
    });
    expect(row).toEqual({
      theme: "dark",
      palette: "custom",
      custom_color: "#2f6b4a",
      background: "mist",
      text_size: "xl",
      sky_glow: "off",
    });
  });

  it("silently ignores a change to someone else's look", async () => {
    const changed = await asUser(
      db,
      alice,
      async (tx) =>
        (await tx.query("update public.profiles set palette = 'plum' where id = $1", [bob]))
          .affectedRows,
    );
    expect(changed).toBe(0);
    const { rows } = await db.query("select palette from public.profiles where id = $1", [bob]);
    expect(rows).toEqual([{ palette: "ember" }]);
  });

  it.each([
    ["theme = 'sepia'"],
    ["palette = 'neon'"],
    ["background = 'black'"],
    ["text_size = 's'"],
    ["sky_glow = 'max'"],
    ["custom_color = 'red'"],
    ["custom_color = '#FFFFFF'"],
    ["palette = 'custom', custom_color = null"],
  ])("refuses %s", async (change) => {
    await expect(
      asUser(db, bob, (tx) =>
        tx.query(`update public.profiles set ${change} where id = $1`, [bob]),
      ),
    ).rejects.toThrow(/violates check constraint/);
  });
});
