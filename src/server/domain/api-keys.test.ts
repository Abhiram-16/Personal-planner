import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashApiKey } from "@/server/api-key";
import {
  createApiKey,
  KeyLimitError,
  listApiKeys,
  MAX_API_KEYS,
  revokeApiKey,
} from "@/server/domain/api-keys";
import { fakeDb } from "@/server/domain/fake-db";

const userId = "00000000-0000-4000-8000-00000000000a";
const keyId = "70000000-0000-4000-8000-000000000001";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-27T09:00:00.000Z"));
});
afterEach(() => vi.useRealTimers());

describe("listApiKeys", () => {
  it("lists the user's live keys, newest first, without their hashes", async () => {
    const { db, calls } = fakeDb({
      data: [
        {
          id: keyId,
          name: "Claude",
          prefix: "smt_k3Fq",
          created_at: "2026-12-27T08:00:00Z",
          last_used_at: null,
        },
      ],
    });

    expect(await listApiKeys({ userId, db })).toEqual([
      {
        id: keyId,
        name: "Claude",
        prefix: "smt_k3Fq",
        createdAt: "2026-12-27T08:00:00Z",
        lastUsedAt: null,
      },
    ]);
    expect(calls).toEqual([
      ["from", "api_keys"],
      ["select", "id, name, prefix, created_at, last_used_at"],
      ["eq", "user_id", userId],
      ["is", "revoked_at", null],
      ["order", "created_at", { ascending: false }],
    ]);
  });

  it("reports a failed read", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(listApiKeys({ userId, db })).rejects.toThrow("listApiKeys failed: boom");
  });
});

describe("createApiKey", () => {
  it("returns the full key once and saves only its hash and prefix", async () => {
    const { db, byTable } = fakeDb({}, { api_keys: { count: 2, data: { id: keyId } } });

    const made = await createApiKey({ userId, db }, { name: "  Claude  " });

    expect(made.id).toBe(keyId);
    expect(made.key).toMatch(/^smt_[A-Za-z0-9_-]{43}$/);
    const insert = byTable.api_keys!.find(([method]) => method === "insert");
    expect(insert?.[1]).toEqual({
      user_id: userId,
      name: "Claude",
      prefix: made.key.slice(0, 8),
      key_hash: hashApiKey(made.key),
    });
    expect(JSON.stringify(byTable.api_keys)).not.toContain(made.key);
  });

  it("counts only the user's live keys before adding one", async () => {
    const { db, byTable } = fakeDb({}, { api_keys: { count: 0, data: { id: keyId } } });
    await createApiKey({ userId, db }, { name: "Claude" });
    expect(byTable.api_keys!.slice(0, 3)).toEqual([
      ["select", "id", { count: "exact", head: true }],
      ["eq", "user_id", userId],
      ["is", "revoked_at", null],
    ]);
  });

  it(`stops at ${MAX_API_KEYS} live keys`, async () => {
    const { db, byTable } = fakeDb({}, { api_keys: { count: MAX_API_KEYS } });
    const attempt = createApiKey({ userId, db }, { name: "One more" });
    await expect(attempt).rejects.toBeInstanceOf(KeyLimitError);
    await expect(attempt).rejects.toThrow(/up to 10 keys/);
    expect(byTable.api_keys!.some(([method]) => method === "insert")).toBe(false);
  });

  it("needs a name of 40 characters or fewer", async () => {
    const { db } = fakeDb({ count: 0 });
    await expect(createApiKey({ userId, db }, { name: "   " })).rejects.toThrow(/name/);
    await expect(createApiKey({ userId, db }, { name: "x".repeat(41) })).rejects.toThrow(/40/);
  });

  it("reports a failed save", async () => {
    const { db } = fakeDb({ count: 0, error: { message: "boom" } });
    await expect(createApiKey({ userId, db }, { name: "Claude" })).rejects.toThrow(
      "createApiKey failed: boom",
    );
  });
});

describe("revokeApiKey", () => {
  it("stamps the revoke time on the user's own live key", async () => {
    const { db, calls } = fakeDb({});
    await revokeApiKey({ userId, db }, { id: keyId });
    expect(calls).toEqual([
      ["from", "api_keys"],
      ["update", { revoked_at: "2026-12-27T09:00:00.000Z" }],
      ["eq", "id", keyId],
      ["eq", "user_id", userId],
      ["is", "revoked_at", null],
    ]);
  });

  it("needs a real id", async () => {
    const { db } = fakeDb({});
    await expect(revokeApiKey({ userId, db }, { id: "nope" })).rejects.toThrow();
  });

  it("reports a failed revoke", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(revokeApiKey({ userId, db }, { id: keyId })).rejects.toThrow(
      "revokeApiKey failed: boom",
    );
  });
});
