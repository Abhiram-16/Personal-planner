import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser } from "./db";

const alice = "00000000-0000-4000-8000-00000000000a";
const bob = "00000000-0000-4000-8000-00000000000b";

const seed = (tx: PGlite) =>
  tx
    .query<{ seeded: boolean }>("select public.seed_starter_planner() as seeded")
    .then((r) => r.rows[0]?.seeded);

const countFor = async (db: PGlite, table: string, user: string) =>
  (
    await db.query<{ n: number }>(
      `select count(*)::int as n from public.${table} where user_id = $1`,
      [user],
    )
  ).rows[0]?.n;

describe.each([
  ["on", true],
  ["off", false],
])("seed_starter_planner (auto grant %s)", (_label, autoGrant) => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb({ autoGrant });
    await createUser(db, alice);
    await createUser(db, bob);
  });

  it("gives a new user their starter areas, habits and day types", async () => {
    const counts = await asUser(db, alice, async (tx) => {
      expect(await seed(tx)).toBe(true);
      const areas = await tx.query<{ name: string; position: number }>(
        "select name, position from public.areas order by position",
      );
      const habits = await tx.query<{ area: string; title: string }>(
        `select a.name as area, h.title from public.habits h
         join public.areas a on a.id = h.area_id
         order by a.position, h.position`,
      );
      const dayTypes = await tx.query<{ name: string }>(
        "select name from public.day_types order by position",
      );
      return { areas: areas.rows, habits: habits.rows, dayTypes: dayTypes.rows };
    });

    expect(counts.areas.map((a) => a.name)).toEqual([
      "Body",
      "Mind",
      "Work and study",
      "Skin and hair",
      "Money",
      "Home",
      "People",
    ]);
    expect(counts.habits).toHaveLength(13);
    expect(counts.habits[0]).toEqual({ area: "Body", title: "Move for 30 minutes" });
    expect(counts.dayTypes.map((d) => d.name)).toEqual(["Gym day", "Work day", "Rest day"]);
  });

  it("only writes rows for the user who calls it", async () => {
    await db.exec("begin");
    try {
      await db.exec("set local role authenticated");
      await db.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: alice, role: "authenticated" }),
      ]);
      await seed(db);
      await db.exec("reset role");
      expect(await countFor(db, "areas", alice)).toBe(7);
      expect(await countFor(db, "areas", bob)).toBe(0);
      expect(await countFor(db, "habits", bob)).toBe(0);
    } finally {
      await db.exec("rollback");
    }
  });

  it("does nothing the second time", async () => {
    const result = await asUser(db, alice, async (tx) => {
      const first = await seed(tx);
      const second = await seed(tx);
      const { rows } = await tx.query<{ n: number }>("select count(*)::int as n from public.areas");
      return { first, second, areas: rows[0]?.n };
    });
    expect(result).toEqual({ first: true, second: false, areas: 7 });
  });

  it("does not reseed a user who removed their starter areas", async () => {
    const result = await asUser(db, alice, async (tx) => {
      await seed(tx);
      await tx.query("update public.areas set deleted_at = now()");
      return seed(tx);
    });
    expect(result).toBe(false);
  });

  it("refuses signed-out visitors", async () => {
    await expect(asUser(db, null, seed)).rejects.toThrow(/permission denied/);
  });
});
