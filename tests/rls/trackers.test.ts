import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser } from "./db";

const alice = "00000000-0000-4000-8000-00000000000a";

describe.each([
  ["on", true],
  ["off", false],
])("tracker rules (auto grant %s)", (_label, autoGrant) => {
  let db: PGlite;
  let tracker: string;

  beforeAll(async () => {
    db = await createTestDb({ autoGrant });
    await createUser(db, alice);
    const { rows } = await db.query<{ id: string }>(
      "insert into public.trackers (user_id, name, kind, unit, start_date) values ($1, 'Water', 'counter', 'litres', '2026-12-01') returning id",
      [alice],
    );
    tracker = rows[0]!.id;
  });

  it("logs, changes and clears a day's value", async () => {
    const seen = await asUser(db, alice, async (tx) => {
      const read = async () =>
        (await tx.query<{ value: string }>("select value::text from public.tracker_logs")).rows;
      await tx.query(
        "insert into public.tracker_logs (tracker_id, date, value) values ($1, '2026-12-20', 1.5)",
        [tracker],
      );
      const first = await read();
      await tx.query("update public.tracker_logs set value = 2 where tracker_id = $1", [tracker]);
      const second = await read();
      await tx.query("delete from public.tracker_logs where tracker_id = $1", [tracker]);
      return [first, second, await read()];
    });
    expect(seen).toEqual([[{ value: "1.50" }], [{ value: "2.00" }], []]);
  });

  it("refuses a value of zero or less (clearing deletes the row instead)", async () => {
    for (const value of [0, -1]) {
      await expect(
        asUser(db, alice, (tx) =>
          tx.query(
            "insert into public.tracker_logs (tracker_id, date, value) values ($1, '2026-12-20', $2)",
            [tracker, value],
          ),
        ),
      ).rejects.toThrow(/check/);
    }
  });

  it("only knows check and counter trackers", async () => {
    await expect(
      asUser(db, alice, (tx) =>
        tx.query(
          "insert into public.trackers (name, kind, start_date) values ('X', 'timer', '2026-12-20')",
        ),
      ),
    ).rejects.toThrow(/check/);
  });

  it("keeps a tracker's kind and start date fixed once made", async () => {
    for (const change of ["kind = 'check'", "start_date = '2026-01-01'"]) {
      await expect(
        asUser(db, alice, (tx) => tx.query(`update public.trackers set ${change}`)),
      ).rejects.toThrow(/permission denied/);
    }
  });
});
