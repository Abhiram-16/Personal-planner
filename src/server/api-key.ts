import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/server/db/types";

// A personal access key is "smt_" and 43 characters of base64url: 32 random
// bytes, so it can't be guessed. Only its SHA-256 hash is stored. A slow hash
// like bcrypt only matters for passwords people choose, not for random keys.

const KEY_PATTERN = /^smt_[A-Za-z0-9_-]{43}$/;

export type NewKey = { key: string; prefix: string; hash: string };

/** The SHA-256 hash of a key, as 64 hex characters. */
export function hashApiKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

/** A new random key, the start of it to show in lists, and the hash to store. */
export function generateApiKey(): NewKey {
  const key = `smt_${randomBytes(32).toString("base64url")}`;
  return { key, prefix: key.slice(0, 8), hash: hashApiKey(key) };
}

/** The key in an "Authorization: Bearer smt_…" header, or null if there isn't a well-formed one. */
export function bearerKey(header: string | null | undefined): string | null {
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header ?? "");
  const key = match?.[1];
  return key && KEY_PATTERN.test(key) ? key : null;
}

/**
 * The user a request's key acts for, or null for a missing, malformed, unknown
 * or revoked key. `db` is a client without a session (Supabase's anon role).
 */
export async function resolveApiKey(
  db: SupabaseClient<Database>,
  authorization: string | null | undefined,
): Promise<string | null> {
  const key = bearerKey(authorization);
  if (!key) return null;
  const { data, error } = await db.rpc("resolve_api_key", { p_key_hash: hashApiKey(key) });
  if (error) throw new Error(`resolveApiKey failed: ${error.message}`);
  return typeof data === "string" ? data : null;
}
