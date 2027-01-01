import { describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import { keyContext } from "@/server/mcp/context";

const userId = "00000000-0000-4000-8000-00000000000a";
const key = `smt_${"A".repeat(43)}`;

function deps(owner: string | null) {
  const anon = fakeDb({ data: owner });
  const acting = fakeDb({});
  return {
    anon: vi.fn(() => anon.db),
    mint: vi.fn(async (id: string) => `token-for-${id}`),
    client: vi.fn(() => acting.db),
    acting: acting.db,
  };
}

describe("keyContext", () => {
  it("acts as the key's owner with a token signed for them", async () => {
    const d = deps(userId);
    const ctx = await keyContext(`Bearer ${key}`, d);
    expect(ctx).toEqual({ userId, db: d.acting });
    expect(d.mint).toHaveBeenCalledWith(userId);
    expect(d.client).toHaveBeenCalledWith(`token-for-${userId}`);
  });

  it("makes no token for an unknown or revoked key", async () => {
    const d = deps(null);
    expect(await keyContext(`Bearer ${key}`, d)).toBeNull();
    expect(d.mint).not.toHaveBeenCalled();
  });

  it("makes no token without a well-formed key", async () => {
    for (const header of [null, "", "Bearer nope", `Basic ${key}`]) {
      const d = deps(userId);
      expect(await keyContext(header, d)).toBeNull();
      expect(d.mint).not.toHaveBeenCalled();
    }
  });
});
