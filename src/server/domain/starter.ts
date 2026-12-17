import type { Ctx } from "@/server/domain/context";

/**
 * Gives the signed-in user their starter areas, habits and day types the
 * first time, and does nothing after that. Returns whether it seeded.
 *
 * The database function runs as the user (security invoker) and reads the
 * user from the session, so ctx.db must be that user's client.
 */
export async function seedStarterPlanner(ctx: Ctx): Promise<boolean> {
  const { data, error } = await ctx.db.rpc("seed_starter_planner");
  if (error) throw new Error(`seedStarterPlanner failed: ${error.message}`);
  return data === true;
}
