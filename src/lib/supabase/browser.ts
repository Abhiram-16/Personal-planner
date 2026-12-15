import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/server/db/types";

/** Supabase client for client components. The session lives in cookies. */
export function createSupabaseBrowserClient() {
  const { url, publishableKey } = publicEnv();
  return createBrowserClient<Database>(url, publishableKey);
}
