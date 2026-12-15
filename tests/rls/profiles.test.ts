import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser } from "./db";

const alice = "00000000-0000-4000-8000-00000000000a";
const bob = "00000000-0000-4000-8000-00000000000b";

describe.each([
  ["on", true],
  ["off", false],
])("profiles row-level security (auto grant %s)", (_label, autoGrant) => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb({ autoGrant });
    await createUser(db, alice, "Alice Example");
    await createUser(db, bob, "Bob Example");
  });

  it("creates a profile on signup with the Google name", async () => {
    const { rows } = await db.query(
      "select display_name, timezone from public.profiles where id = $1",
      [alice],
    );
    expect(rows).toEqual([{ display_name: "Alice Example", timezone: "UTC" }]);
  });

  it("lets a user read their own profile and no one else's", async () => {
    const rows = await asUser(
      db,
      alice,
      async (tx) => (await tx.query("select id from public.profiles")).rows,
    );
    expect(rows).toEqual([{ id: alice }]);
  });

  it("does not let a user read another user's profile by id", async () => {
    const rows = await asUser(
      db,
      alice,
      async (tx) => (await tx.query("select * from public.profiles where id = $1", [bob])).rows,
    );
    expect(rows).toEqual([]);
  });

  it("lets a user update their own name and timezone", async () => {
    const row = await asUser(db, alice, async (tx) => {
      await tx.query(
        "update public.profiles set display_name = 'Al', timezone = 'Asia/Kolkata' where id = $1",
        [alice],
      );
      return (
        await tx.query("select display_name, timezone from public.profiles where id = $1", [alice])
      ).rows[0];
    });
    expect(row).toEqual({ display_name: "Al", timezone: "Asia/Kolkata" });
  });

  it("refreshes updated_at when a user edits their profile", async () => {
    const changed = await asUser(db, alice, async (tx) => {
      await tx.query("update public.profiles set display_name = 'Al' where id = $1", [alice]);
      const { rows } = await tx.query<{ changed: boolean }>(
        "select updated_at > created_at as changed from public.profiles where id = $1",
        [alice],
      );
      return rows[0]?.changed;
    });
    expect(changed).toBe(true);
  });

  it("silently ignores an update to another user's profile", async () => {
    const changed = await asUser(db, alice, async (tx) => {
      const res = await tx.query(
        "update public.profiles set display_name = 'hacked' where id = $1",
        [bob],
      );
      return res.affectedRows;
    });
    expect(changed).toBe(0);
    const { rows } = await db.query("select display_name from public.profiles where id = $1", [
      bob,
    ]);
    expect(rows).toEqual([{ display_name: "Bob Example" }]);
  });

  it("does not let a user change the id column", async () => {
    await expect(
      asUser(db, alice, (tx) =>
        tx.query("update public.profiles set id = $1 where id = $2", [bob, alice]),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("does not let a user insert or delete profiles", async () => {
    await expect(
      asUser(db, alice, (tx) =>
        tx.query("insert into public.profiles (id) values ($1)", [
          "00000000-0000-4000-8000-00000000000c",
        ]),
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      asUser(db, alice, (tx) => tx.query("delete from public.profiles where id = $1", [alice])),
    ).rejects.toThrow(/permission denied/);
  });

  it("gives signed-out visitors no access", async () => {
    await expect(
      asUser(db, null, (tx) => tx.query("select * from public.profiles")),
    ).rejects.toThrow(/permission denied/);
  });
});
