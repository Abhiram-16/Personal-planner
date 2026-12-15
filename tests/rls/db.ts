import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const root = join(import.meta.dirname, "..", "..");

/**
 * A fresh in-memory Postgres with the Supabase stub and every migration applied.
 * `autoGrant` mirrors the project setting "Grant API access to new tables
 * automatically", so tests can prove migrations are safe with it on or off.
 */
export async function createTestDb({ autoGrant }: { autoGrant: boolean }): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(readFileSync(join(import.meta.dirname, "supabase-stub.sql"), "utf8"));
  if (autoGrant) {
    await db.exec(
      "alter default privileges in schema public grant all on tables to anon, authenticated, service_role",
    );
  }
  const dir = join(root, "supabase", "migrations");
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    await db.exec(readFileSync(join(dir, file), "utf8"));
  }
  return db;
}

/** Inserts an auth user, which fires the signup trigger. */
export async function createUser(db: PGlite, id: string, fullName?: string): Promise<void> {
  await db.query("insert into auth.users (id, raw_user_meta_data) values ($1, $2)", [
    id,
    fullName ? { full_name: fullName } : {},
  ]);
}

/**
 * Runs `fn` as a signed-in user (role `authenticated` with that user's JWT),
 * or as a signed-out visitor when userId is null. Always rolled back.
 */
export async function asUser<T>(
  db: PGlite,
  userId: string | null,
  fn: (tx: PGlite) => Promise<T>,
): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec(`set local role ${userId ? "authenticated" : "anon"}`);
    if (userId) {
      await db.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: userId, role: "authenticated" }),
      ]);
    }
    return await fn(db);
  } finally {
    await db.exec("rollback");
  }
}
