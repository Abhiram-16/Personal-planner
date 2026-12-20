import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser } from "./db";

const alice = "00000000-0000-4000-8000-00000000000a";
const bob = "00000000-0000-4000-8000-00000000000b";

/** The two steps setDayType runs: add the day if missing, then set its day type. */
async function setDayType(tx: PGlite, date: string, dayTypeId: string | null) {
  await tx.query(
    "insert into public.days (date, day_type_id) values ($1, $2) on conflict (user_id, date) do nothing",
    [date, dayTypeId],
  );
  await tx.query(
    "update public.days set day_type_id = $2 where user_id = auth.uid() and date = $1",
    [date, dayTypeId],
  );
}

/** The id of a user's day type, read as the database owner. */
async function dayTypeOf(db: PGlite, user: string, name: string) {
  const { rows } = await db.query<{ id: string }>(
    "select id from public.day_types where user_id = $1 and name = $2",
    [user, name],
  );
  return rows[0]!.id;
}

describe.each([
  ["on", true],
  ["off", false],
])("setting a day type (auto grant %s)", (_label, autoGrant) => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb({ autoGrant });
    for (const user of [alice, bob]) {
      await createUser(db, user);
      await db.query(
        "insert into public.day_types (user_id, name, color) values ($1, 'Gym day', '#ff6a3d'), ($1, 'Rest day', '#1f9e8f')",
        [user],
      );
    }
  });

  it("lets a user set, change and clear their own day's type", async () => {
    const gym = await dayTypeOf(db, alice, "Gym day");
    const rest = await dayTypeOf(db, alice, "Rest day");
    const seen = await asUser(db, alice, async (tx) => {
      const read = async () =>
        (await tx.query<{ day_type_id: string | null }>("select day_type_id from public.days"))
          .rows;
      await setDayType(tx, "2026-12-19", gym);
      const first = await read();
      await setDayType(tx, "2026-12-19", rest);
      const second = await read();
      await setDayType(tx, "2026-12-19", null);
      return [first, second, await read()];
    });
    expect(seen).toEqual([
      [{ day_type_id: gym }],
      [{ day_type_id: rest }],
      [{ day_type_id: null }],
    ]);
  });

  it("refuses someone else's day type, on a new day and on an existing one", async () => {
    const bobs = await dayTypeOf(db, bob, "Gym day");
    await expect(asUser(db, alice, (tx) => setDayType(tx, "2026-12-20", bobs))).rejects.toThrow(
      /foreign key/,
    );
    await expect(
      asUser(db, alice, async (tx) => {
        await setDayType(tx, "2026-12-21", null);
        await setDayType(tx, "2026-12-21", bobs);
      }),
    ).rejects.toThrow(/foreign key/);
  });
});
