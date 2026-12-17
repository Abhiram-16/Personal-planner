import { describe, expect, it } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import { seedStarterPlanner } from "@/server/domain/starter";

const userId = "00000000-0000-4000-8000-00000000000a";

describe("seedStarterPlanner", () => {
  it("calls the seed function and reports that it seeded", async () => {
    const { db, calls } = fakeDb({ data: true });
    await expect(seedStarterPlanner({ userId, db })).resolves.toBe(true);
    expect(calls).toEqual([["rpc", "seed_starter_planner"]]);
  });

  it("reports false when the user already has a planner", async () => {
    const { db } = fakeDb({ data: false });
    await expect(seedStarterPlanner({ userId, db })).resolves.toBe(false);
  });

  it("throws when the call fails", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(seedStarterPlanner({ userId, db })).rejects.toThrow(
      "seedStarterPlanner failed: boom",
    );
  });
});
