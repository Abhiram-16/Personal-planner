import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/server/db/types";

/**
 * Supabase client for server components, route handlers and server actions,
 * acting as the signed-in user so row-level security applies.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  // The Supabase auth client reads the clock as soon as it is created, to
  // check the session's expiry. With partial prefetching, cookies can resolve
  // while Next is still prerendering, so io() marks the rest as request-time.
  await io();
  const { url, publishableKey } = publicEnv();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server components can't set cookies. The proxy refreshes the
          // session on every request, so this is safe to ignore.
        }
      },
    },
  });
}
