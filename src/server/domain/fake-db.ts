import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/server/db/types";

type Call = [method: string, ...args: unknown[]];
type Result = { data?: unknown; count?: number | null; error?: { message: string } | null };

/**
 * A stand-in for the Supabase client in unit tests. Every query-builder call
 * is recorded, and awaiting a query resolves to `result`.
 *
 * Pass `tables` to give each table (or rpc function) its own result, for
 * functions that run several queries. Calls are then also recorded per table.
 */
export function fakeDb(result: Result, tables: Record<string, Result> = {}) {
  const calls: Call[] = [];
  const byTable: Record<string, Call[]> = {};

  function builder(name: string, log: Call[]): unknown {
    const own = tables[name] ?? result;
    const proxy: unknown = new Proxy(
      {},
      {
        get(_target, method: string) {
          if (method === "then") {
            return (resolve: (value: unknown) => void) =>
              resolve({ data: null, error: null, ...own });
          }
          return (...args: unknown[]) => {
            calls.push([method, ...args]);
            log.push([method, ...args]);
            return proxy;
          };
        },
      },
    );
    return proxy;
  }

  function start(kind: "from" | "rpc", name: string, args: unknown[]) {
    calls.push([kind, name, ...args]);
    const log: Call[] = (byTable[name] ??= []);
    return builder(name, log);
  }

  const db = {
    from: (table: string) => start("from", table, []),
    rpc: (fn: string, ...args: unknown[]) => start("rpc", fn, args),
  } as unknown as SupabaseClient<Database>;

  return { db, calls, byTable };
}
