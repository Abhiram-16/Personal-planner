import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser } from "./db";

const alice = "00000000-0000-4000-8000-00000000000a";
const bob = "00000000-0000-4000-8000-00000000000b";
const carol = "00000000-0000-4000-8000-00000000000c";

/** Fixed ids for each user's sample rows, so tests can aim at someone else's. */
function idsFor(user: string) {
  const tail = user.slice(-12);
  return {
    area: `10000000-0000-4000-8000-${tail}`,
    dayType: `20000000-0000-4000-8000-${tail}`,
    habit: `30000000-0000-4000-8000-${tail}`,
    task: `40000000-0000-4000-8000-${tail}`,
    tracker: `50000000-0000-4000-8000-${tail}`,
  };
}

/** One of each row for a user, written as the database owner (RLS bypassed). */
async function addSampleRows(db: PGlite, user: string) {
  const id = idsFor(user);
  await db.query(
    "insert into public.areas (id, user_id, name, color) values ($1, $2, 'Body', '#ff6a3d')",
    [id.area, user],
  );
  await db.query(
    "insert into public.day_types (id, user_id, name, color) values ($1, $2, 'Gym day', '#ff6a3d')",
    [id.dayType, user],
  );
  await db.query(
    "insert into public.habits (id, user_id, area_id, title) values ($1, $2, $3, 'Walk')",
    [id.habit, user, id.area],
  );
  await db.query(
    "insert into public.habit_checks (user_id, habit_id, date) values ($1, $2, '2026-12-15')",
    [user, id.habit],
  );
  await db.query(
    "insert into public.tasks (id, user_id, area_id, title, date) values ($1, $2, $3, 'Call the bank', '2026-12-15')",
    [id.task, user, id.area],
  );
  await db.query(
    "insert into public.days (user_id, date, day_type_id, win) values ($1, '2026-12-15', $2, 'Ran 5k')",
    [user, id.dayType],
  );
  await db.query(
    "insert into public.trackers (id, user_id, name, kind, start_date) values ($1, $2, 'Yoga', 'check', '2026-11-01')",
    [id.tracker, user],
  );
  await db.query(
    "insert into public.tracker_logs (user_id, tracker_id, date, value) values ($1, $2, '2026-12-15', 1)",
    [user, id.tracker],
  );
}

type TableSpec = {
  table: string;
  /** SQL that adds a row owned by $1, given that owner's ids. */
  insert: (owner: string) => [string, unknown[]];
  /** A column the owner may edit, or null when rows can't be edited. */
  edit: string | null;
  /** Whether the owner may hard-delete rows. */
  deletable: boolean;
};

const tables: TableSpec[] = [
  {
    table: "areas",
    insert: (o) => [
      "insert into public.areas (user_id, name, color) values ($1, 'X', '#7a5af5')",
      [o],
    ],
    edit: "name = 'Changed'",
    deletable: false,
  },
  {
    table: "day_types",
    insert: (o) => [
      "insert into public.day_types (user_id, name, color) values ($1, 'X', '#7a5af5')",
      [o],
    ],
    edit: "name = 'Changed'",
    deletable: false,
  },
  {
    table: "habits",
    insert: (o) => [
      "insert into public.habits (user_id, area_id, title) values ($1, $2, 'X')",
      [o, idsFor(o).area],
    ],
    edit: "title = 'Changed'",
    deletable: false,
  },
  {
    table: "habit_checks",
    insert: (o) => [
      "insert into public.habit_checks (user_id, habit_id, date) values ($1, $2, '2026-12-16')",
      [o, idsFor(o).habit],
    ],
    edit: null,
    deletable: true,
  },
  {
    table: "tasks",
    insert: (o) => ["insert into public.tasks (user_id, title) values ($1, 'X')", [o]],
    edit: "title = 'Changed'",
    deletable: false,
  },
  {
    table: "days",
    insert: (o) => ["insert into public.days (user_id, date) values ($1, '2026-12-16')", [o]],
    edit: "win = 'Changed'",
    deletable: false,
  },
  {
    table: "trackers",
    insert: (o) => [
      "insert into public.trackers (user_id, name, kind, start_date) values ($1, 'X', 'counter', '2026-12-16')",
      [o],
    ],
    edit: "name = 'Changed'",
    deletable: false,
  },
  {
    table: "tracker_logs",
    insert: (o) => [
      "insert into public.tracker_logs (user_id, tracker_id, date, value) values ($1, $2, '2026-12-16', 2)",
      [o, idsFor(o).tracker],
    ],
    edit: "value = 3",
    deletable: true,
  },
];

describe.each([
  ["on", true],
  ["off", false],
])("planner row-level security (auto grant %s)", (_label, autoGrant) => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb({ autoGrant });
    for (const user of [alice, bob, carol]) {
      await createUser(db, user);
      await addSampleRows(db, user);
    }
  });

  describe.each(tables)("$table", ({ table, insert, edit, deletable }) => {
    it("shows a user only their own rows", async () => {
      const owners = await asUser(
        db,
        alice,
        async (tx) =>
          (await tx.query<{ user_id: string }>(`select user_id from public.${table}`)).rows,
      );
      expect(owners.length).toBeGreaterThan(0);
      expect(owners.every((r) => r.user_id === alice)).toBe(true);
    });

    it("lets a user add their own rows", async () => {
      const [sql, params] = insert(alice);
      const added = await asUser(
        db,
        alice,
        async (tx) => (await tx.query(sql, params)).affectedRows,
      );
      expect(added).toBe(1);
    });

    it("does not let a user add rows for someone else", async () => {
      const [sql, params] = insert(bob);
      await expect(asUser(db, alice, (tx) => tx.query(sql, params))).rejects.toThrow();
    });

    it("does not let a user change or remove someone else's rows", async () => {
      const affected = await asUser(db, alice, async (tx) => {
        const change = edit
          ? (await tx.query(`update public.${table} set ${edit} where user_id = $1`, [bob]))
              .affectedRows
          : 0;
        const removed = deletable
          ? (await tx.query(`delete from public.${table} where user_id = $1`, [bob])).affectedRows
          : 0;
        return (change ?? 0) + (removed ?? 0);
      });
      expect(affected).toBe(0);
    });

    it("does not let a user hand a row to someone else", async () => {
      await expect(
        asUser(db, alice, (tx) =>
          tx.query(`update public.${table} set user_id = $1 where user_id = $2`, [bob, alice]),
        ),
      ).rejects.toThrow(/permission denied/);
    });

    if (edit) {
      it("lets a user edit their own rows and refreshes updated_at", async () => {
        const rows = await asUser(db, alice, async (tx) => {
          await tx.query(`update public.${table} set ${edit} where user_id = $1`, [alice]);
          return (
            await tx.query<{ fresh: boolean }>(
              `select updated_at > created_at as fresh from public.${table} where user_id = $1`,
              [alice],
            )
          ).rows;
        });
        expect(rows.length).toBeGreaterThan(0);
        expect(rows.every((r) => r.fresh)).toBe(true);
      });
    } else {
      it("does not allow edits; rows are added or removed", async () => {
        await expect(
          asUser(db, alice, (tx) =>
            tx.query(`update public.${table} set date = date where user_id = $1`, [alice]),
          ),
        ).rejects.toThrow(/permission denied/);
      });
    }

    if (deletable) {
      it("lets a user remove their own rows", async () => {
        const removed = await asUser(
          db,
          alice,
          async (tx) =>
            (await tx.query(`delete from public.${table} where user_id = $1`, [alice]))
              .affectedRows,
        );
        expect(removed).toBeGreaterThan(0);
      });
    } else {
      it("does not allow hard deletes (removals are soft)", async () => {
        await expect(
          asUser(db, alice, (tx) =>
            tx.query(`delete from public.${table} where user_id = $1`, [alice]),
          ),
        ).rejects.toThrow(/permission denied/);
      });
    }

    it("hides everything from signed-out visitors", async () => {
      await expect(
        asUser(db, null, (tx) => tx.query(`select * from public.${table}`)),
      ).rejects.toThrow(/permission denied/);
    });
  });

  it("fills in user_id from the session when it is left out", async () => {
    const owner = await asUser(db, alice, async (tx) => {
      const { rows } = await tx.query<{ user_id: string }>(
        "insert into public.tasks (title) values ('No owner given') returning user_id",
      );
      return rows[0]?.user_id;
    });
    expect(owner).toBe(alice);
  });

  describe("references to another user's rows", () => {
    const theirs = idsFor(bob);
    const cases: [string, string, unknown[]][] = [
      [
        "a habit in someone else's area",
        "insert into public.habits (area_id, title) values ($1, 'X')",
        [theirs.area],
      ],
      [
        "a task in someone else's area",
        "insert into public.tasks (area_id, title) values ($1, 'X')",
        [theirs.area],
      ],
      [
        "a check on someone else's habit",
        "insert into public.habit_checks (habit_id, date) values ($1, '2026-12-17')",
        [theirs.habit],
      ],
      [
        "a log on someone else's tracker",
        "insert into public.tracker_logs (tracker_id, date, value) values ($1, '2026-12-17', 1)",
        [theirs.tracker],
      ],
      [
        "a day with someone else's day type",
        "insert into public.days (date, day_type_id) values ('2026-12-17', $1)",
        [theirs.dayType],
      ],
    ];

    it.each(cases)("refuses %s", async (_name, sql, params) => {
      await expect(asUser(db, alice, (tx) => tx.query(sql, params))).rejects.toThrow(/foreign key/);
    });

    it("refuses moving a habit into someone else's area", async () => {
      await expect(
        asUser(db, alice, (tx) =>
          tx.query("update public.habits set area_id = $1 where user_id = $2", [
            theirs.area,
            alice,
          ]),
        ),
      ).rejects.toThrow(/foreign key/);
    });
  });

  it("removes every planner row when a user's account is deleted", async () => {
    await db.query("delete from auth.users where id = $1", [carol]);
    for (const { table } of tables) {
      const { rows } = await db.query(`select 1 from public.${table} where user_id = $1`, [carol]);
      expect(rows, table).toEqual([]);
    }
  });
});
