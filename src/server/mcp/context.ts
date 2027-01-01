import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveApiKey } from "@/server/api-key";
import { createAnonClient, createTokenClient } from "@/server/db/keyed";
import type { Database } from "@/server/db/types";
import type { Ctx } from "@/server/domain/context";
import { mintKeyToken } from "@/server/supabase-token";

type Deps = {
  anon: () => SupabaseClient<Database>;
  mint: (userId: string) => Promise<string>;
  client: (token: string) => SupabaseClient<Database>;
};

const live: Deps = {
  anon: createAnonClient,
  mint: (userId) => mintKeyToken(userId),
  client: createTokenClient,
};

/**
 * The context for a request made with a personal access key: the key's owner
 * and a client acting as them. Null for a missing, malformed, unknown or
 * revoked key, before any token is made.
 */
export async function keyContext(
  authorization: string | null,
  deps: Deps = live,
): Promise<Ctx | null> {
  const userId = await resolveApiKey(deps.anon(), authorization);
  if (!userId) return null;
  return { userId, db: deps.client(await deps.mint(userId)) };
}
