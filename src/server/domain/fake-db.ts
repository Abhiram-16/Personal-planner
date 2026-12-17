import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/server/db/types";

type Call = [method: string, ...args: unknown[]];

/**
 * A stand-in for the Supabase client in unit tests. Every query-builder call
 * is recorded, and awaiting the query resolves to `result`.
 */
export function fakeDb(result: { data?: unknown; error?: { message: string } | null }) {
  const calls: Call[] = [];
  const builder: unknown = new Proxy(
    {},
    {
      get(_target, method: string) {
        if (method === "then") {
          return (resolve: (value: unknown) => void) =>
            resolve({ data: null, error: null, ...result });
        }
        return (...args: unknown[]) => {
          calls.push([method, ...args]);
          return builder;
        };
      },
    },
  );
  const db = {
    from(table: string) {
      calls.push(["from", table]);
      return builder;
    },
    rpc(fn: string, ...args: unknown[]) {
      calls.push(["rpc", fn, ...args]);
      return builder;
    },
  } as unknown as SupabaseClient<Database>;
  return { db, calls };
}
