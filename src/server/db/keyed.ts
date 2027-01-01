import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/server/db/types";

const noSession = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

/** A client with no session (Supabase's anon role), for looking up a key. */
export function createAnonClient() {
  const { url, publishableKey } = publicEnv();
  return createClient<Database>(url, publishableKey, { auth: noSession });
}

/** A client that acts as the user a short-lived token was signed for, so RLS applies. */
export function createTokenClient(token: string) {
  const { url, publishableKey } = publicEnv();
  return createClient<Database>(url, publishableKey, { accessToken: async () => token });
}
