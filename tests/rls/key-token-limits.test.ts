import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb, createUser } from "./db";

const alice = "00000000-0000-4000-8000-00000000000a";
const hash = (c: string) => c.repeat(64);

/** Runs `fn` as alice, signed in normally or through a key-minted token. Rolled back. */
async function asAlice<T>(
  db: PGlite,
  via: "session" | "api_key",
  fn: (tx: PGlite) => Promise<T>,
): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec("set local role authenticated");
    const claims = { sub: alice, role: "authenticated", ...(via === "api_key" && { via }) };
    await db.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
    return await fn(db);
  } finally {
    await db.exec("rollback");
  }
}

describe.each([
  ["on", true],
  ["off", false],
])("what a key-minted token may do (auto grant %s)", (_label, autoGrant) => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb({ autoGrant });
    await createUser(db, alice);
    await db.query(
      "insert into public.areas (user_id, name, color) values ($1, 'Body', '#ff6a3d')",
      [alice],
    );
    await db.query(
      "insert into public.api_keys (user_id, name, prefix, key_hash) values ($1, 'Claude', 'smt_abcd', $2)",
      [alice, hash("a")],
    );
  });

  it("acts as the user on their planner", async () => {
    const areas = await asAlice(db, "api_key", (tx) =>
      tx.query("select id from public.areas").then((r) => r.rows.length),
    );
    expect(areas).toBe(1);
  });

  it("can't see the user's keys", async () => {
    const count = (via: "session" | "api_key") =>
      asAlice(db, via, (tx) => tx.query("select id from public.api_keys")).then(
        (r) => r.rows.length,
      );
    expect(await count("session")).toBe(1);
    expect(await count("api_key")).toBe(0);
  });

  it("can't make a new key", async () => {
    await expect(
      asAlice(db, "api_key", (tx) =>
        tx.query(
          "insert into public.api_keys (user_id, name, prefix, key_hash) values ($1, 'Mine now', 'smt_zzzz', $2)",
          [alice, hash("b")],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("can't revoke a key", async () => {
    const revoked = await asAlice(db, "api_key", (tx) =>
      tx.query("update public.api_keys set revoked_at = now()"),
    );
    expect(revoked.affectedRows).toBe(0);
  });

  it("leaves a normal session's access to its keys as it was", async () => {
    const seen = await asAlice(db, "session", async (tx) => {
      await tx.query(
        "insert into public.api_keys (user_id, name, prefix, key_hash) values ($1, 'Phone', 'smt_bbbb', $2)",
        [alice, hash("c")],
      );
      const revoked = await tx.query(
        "update public.api_keys set revoked_at = now() where name = 'Phone'",
      );
      return revoked.affectedRows;
    });
    expect(seen).toBe(1);
  });
});
