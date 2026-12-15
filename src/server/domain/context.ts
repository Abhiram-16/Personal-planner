import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/server/db/types";

/** Who is acting, and a database client that acts as them (RLS applies). */
export type Ctx = {
  userId: string;
  db: SupabaseClient<Database>;
};
