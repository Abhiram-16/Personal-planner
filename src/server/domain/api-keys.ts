import { z } from "zod";
import { generateApiKey } from "@/server/api-key";
import type { Ctx } from "@/server/domain/context";
import { rowId } from "@/server/domain/inputs";

/** How many live keys a user may have at once. */
export const MAX_API_KEYS = 10;

/** Thrown when a user already has the most keys allowed. Its message is safe to show. */
export class KeyLimitError extends Error {
  constructor() {
    super(`You can have up to ${MAX_API_KEYS} keys. Revoke one you no longer use.`);
    this.name = "KeyLimitError";
  }
}

export type ApiKey = {
  id: string;
  name: string;
  /** The start of the key, such as "smt_k3Fq", to tell keys apart. */
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
};

/** The user's live keys, newest first. Revoked keys are gone for good. */
export async function listApiKeys(ctx: Ctx): Promise<ApiKey[]> {
  const { data, error } = await ctx.db
    .from("api_keys")
    .select("id, name, prefix, created_at, last_used_at")
    .eq("user_id", ctx.userId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`listApiKeys failed: ${error.message}`);
  return (data ?? []).map((k) => ({
    id: k.id,
    name: k.name,
    prefix: k.prefix,
    createdAt: k.created_at,
    lastUsedAt: k.last_used_at,
  }));
}

export const createApiKeyInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give the key a name")
    .max(40, "Keep the name to 40 characters or fewer"),
});

/**
 * Makes a key and returns it in full. This is the only time the full key
 * exists outside the user's hands: only its hash is saved.
 */
export async function createApiKey(ctx: Ctx, input: unknown): Promise<{ id: string; key: string }> {
  const { name } = createApiKeyInput.parse(input);
  const { db, userId } = ctx;

  const { count, error: countError } = await db
    .from("api_keys")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("revoked_at", null);
  if (countError) throw new Error(`createApiKey failed: ${countError.message}`);
  if ((count ?? 0) >= MAX_API_KEYS) {
    throw new KeyLimitError();
  }

  const { key, prefix, hash } = generateApiKey();
  const { data, error } = await db
    .from("api_keys")
    .insert({ user_id: userId, name, prefix, key_hash: hash })
    .select("id")
    .single();
  if (error) throw new Error(`createApiKey failed: ${error.message}`);
  return { id: data.id, key };
}

export const revokeApiKeyInput = z.object({ id: rowId });

/** Revokes a key. It stops working at once, and that can't be undone. */
export async function revokeApiKey(ctx: Ctx, input: unknown): Promise<void> {
  const { id } = revokeApiKeyInput.parse(input);
  const { error } = await ctx.db
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", ctx.userId)
    .is("revoked_at", null);
  if (error) throw new Error(`revokeApiKey failed: ${error.message}`);
}
