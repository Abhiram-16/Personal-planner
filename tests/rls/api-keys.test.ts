import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser } from "./db";

const alice = "00000000-0000-4000-8000-00000000000a";
const bob = "00000000-0000-4000-8000-00000000000b";
const hash = (c: string) => c.repeat(64);

describe.each([
  ["on", true],
  ["off", false],
])("api key rules (auto grant %s)", (_label, autoGrant) => {
  let db: PGlite;
  let aliceKey: string;

  beforeAll(async () => {
    db = await createTestDb({ autoGrant });
    await createUser(db, alice);
    await createUser(db, bob);
    const { rows } = await db.query<{ id: string }>(
      "insert into public.api_keys (user_id, name, prefix, key_hash) values ($1, 'Claude', 'smt_abcd', $2) returning id",
      [alice, hash("a")],
    );
    aliceKey = rows[0]!.id;
    await db.query(
      "insert into public.api_keys (user_id, name, prefix, key_hash, revoked_at) values ($1, 'Old', 'smt_wxyz', $2, now())",
      [alice, hash("c")],
    );
  });

  const resolve = (tx: PGlite, keyHash: string) =>
    tx
      .query<{ user_id: string | null }>("select public.resolve_api_key($1) as user_id", [keyHash])
      .then((r) => r.rows[0]!.user_id);

  it("lets a user add, list and revoke their own keys", async () => {
    const seen = await asUser(db, bob, async (tx) => {
      await tx.query(
        "insert into public.api_keys (user_id, name, prefix, key_hash) values ($1, 'Phone', 'smt_bbbb', $2)",
        [bob, hash("b")],
      );
      const listed = await tx.query<{ name: string }>("select name from public.api_keys");
      const revoked = await tx.query(
        "update public.api_keys set revoked_at = now() where name = 'Phone'",
      );
      return [listed.rows, revoked.affectedRows];
    });
    expect(seen).toEqual([[{ name: "Phone" }], 1]);
  });

  it("never lets the key hash be read back, even by its owner", async () => {
    await expect(
      asUser(db, alice, (tx) => tx.query("select key_hash from public.api_keys")),
    ).rejects.toThrow(/permission denied/);
  });

  it("hides one user's keys from another, who can't revoke them either", async () => {
    const seen = await asUser(db, bob, async (tx) => {
      const listed = await tx.query("select id from public.api_keys where id = $1", [aliceKey]);
      const revoked = await tx.query(
        "update public.api_keys set revoked_at = now() where id = $1",
        [aliceKey],
      );
      return [listed.rows.length, revoked.affectedRows];
    });
    expect(seen).toEqual([0, 0]);
  });

  it("won't add a key for someone else", async () => {
    await expect(
      asUser(db, bob, (tx) =>
        tx.query(
          "insert into public.api_keys (user_id, name, prefix, key_hash) values ($1, 'Sneaky', 'smt_ssss', $2)",
          [alice, hash("d")],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("allows nothing but revoking: no renaming, and a revoked key stays revoked", async () => {
    await expect(
      asUser(db, alice, (tx) => tx.query("update public.api_keys set name = 'Renamed'")),
    ).rejects.toThrow(/permission denied/);
    const unrevoked = await asUser(db, alice, (tx) =>
      tx.query("update public.api_keys set revoked_at = null where name = 'Old'"),
    );
    expect(unrevoked.affectedRows).toBe(0);
    await expect(
      asUser(db, alice, (tx) =>
        tx.query("update public.api_keys set revoked_at = null where id = $1", [aliceKey]),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("can't be deleted, only revoked", async () => {
    await expect(
      asUser(db, alice, (tx) => tx.query("delete from public.api_keys")),
    ).rejects.toThrow(/permission denied/);
  });

  it("refuses a malformed prefix or hash", async () => {
    for (const [prefix, keyHash] of [
      ["abcd", hash("e")],
      ["smt_abcd", "not-a-hash"],
    ]) {
      await expect(
        asUser(db, alice, (tx) =>
          tx.query(
            "insert into public.api_keys (user_id, name, prefix, key_hash) values ($1, 'Bad', $2, $3)",
            [alice, prefix, keyHash],
          ),
        ),
      ).rejects.toThrow(/check/);
    }
  });

  it("shows signed-out visitors nothing", async () => {
    await expect(
      asUser(db, null, (tx) => tx.query("select id from public.api_keys")),
    ).rejects.toThrow(/permission denied/);
  });

  it("resolves a live key to its owner for a signed-out caller", async () => {
    const owner = await asUser(db, null, (tx) => resolve(tx, hash("a")));
    expect(owner).toBe(alice);
  });

  it("notes when a key was used, at most once a minute", async () => {
    // now() is fixed inside a transaction, so seed older times and compare.
    const usedAfter = (seeded: string) =>
      asUser(db, null, async (tx) => {
        await tx.exec("reset role");
        await tx.query(
          `update public.api_keys set last_used_at = now() - interval '${seeded}' where id = $1`,
          [aliceKey],
        );
        await tx.exec("set local role anon");
        await resolve(tx, hash("a"));
        await tx.exec("reset role");
        const { rows } = await tx.query<{ age: string }>(
          "select (now() - last_used_at)::text as age from public.api_keys where id = $1",
          [aliceKey],
        );
        return rows[0]!.age;
      });
    expect(await usedAfter("30 seconds")).toBe("00:00:30");
    expect(await usedAfter("2 minutes")).toBe("00:00:00");
  });

  it("returns nothing for a revoked or unknown key", async () => {
    const owners = await asUser(db, null, async (tx) => [
      await resolve(tx, hash("c")),
      await resolve(tx, hash("f")),
    ]);
    expect(owners).toEqual([null, null]);
  });

  it("can't be called by a signed-in session, only by keyed requests", async () => {
    await expect(asUser(db, alice, (tx) => resolve(tx, hash("a")))).rejects.toThrow(
      /permission denied/,
    );
  });
});
