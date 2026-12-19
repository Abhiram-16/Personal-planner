import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser } from "./db";

const alice = "00000000-0000-4000-8000-00000000000a";
const bob = "00000000-0000-4000-8000-00000000000b";

/** The two steps saveDayProgress runs: add the day if missing, then set the counts. */
async function save(tx: PGlite, date: string, done: number, total: number) {
  await tx.query(
    "insert into public.days (date, done_count, total_count) values ($1, $2, $3) on conflict (user_id, date) do nothing",
    [date, done, total],
  );
  await tx.query(
    "update public.days set done_count = $2, total_count = $3 where user_id = auth.uid() and date = $1",
    [date, done, total],
  );
}

describe.each([
  ["on", true],
  ["off", false],
])("day progress (auto grant %s)", (_label, autoGrant) => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb({ autoGrant });
    await createUser(db, alice);
    await createUser(db, bob);
    await db.query(
      "insert into public.days (user_id, date, done_count, total_count) values ($1, '2026-12-18', 3, 5)",
      [bob],
    );
  });

  it("lets a user save and then update their own day's counts", async () => {
    const counts = await asUser(db, alice, async (tx) => {
      await save(tx, "2026-12-19", 1, 4);
      await save(tx, "2026-12-19", 4, 4);
      return (await tx.query("select done_count, total_count from public.days")).rows;
    });
    expect(counts).toEqual([{ done_count: 4, total_count: 4 }]);
  });

  it("starts a new day at 0 of 0", async () => {
    const counts = await asUser(db, alice, async (tx) => {
      await tx.query("insert into public.days (date) values ('2026-12-20')");
      return (await tx.query("select done_count, total_count from public.days")).rows;
    });
    expect(counts).toEqual([{ done_count: 0, total_count: 0 }]);
  });

  it("neither shows nor changes someone else's counts", async () => {
    const result = await asUser(db, alice, async (tx) => {
      const seen = (await tx.query("select 1 from public.days where user_id = $1", [bob])).rows;
      const changed = (
        await tx.query("update public.days set done_count = 0 where user_id = $1", [bob])
      ).affectedRows;
      return { seen: seen.length, changed };
    });
    expect(result).toEqual({ seen: 0, changed: 0 });
  });

  it("rejects counts that make no sense", async () => {
    await expect(asUser(db, alice, (tx) => save(tx, "2026-12-19", 5, 4))).rejects.toThrow(
      /days_progress_counts/,
    );
    await expect(asUser(db, alice, (tx) => save(tx, "2026-12-19", -1, 4))).rejects.toThrow(
      /days_progress_counts/,
    );
  });

  it("still does not let a user move a day to another date", async () => {
    await expect(
      asUser(db, alice, async (tx) => {
        await save(tx, "2026-12-19", 1, 4);
        await tx.query("update public.days set date = '2026-12-01'");
      }),
    ).rejects.toThrow(/permission denied/);
  });

  it("hides every day from signed-out visitors", async () => {
    await expect(
      asUser(db, null, (tx) => tx.query("select done_count from public.days")),
    ).rejects.toThrow(/permission denied/);
  });
});
