import { describe, expect, it } from "vitest";
import { bearerKey, generateApiKey, hashApiKey, resolveApiKey } from "@/server/api-key";
import { fakeDb } from "@/server/domain/fake-db";

const userId = "00000000-0000-4000-8000-00000000000a";
const key = `smt_${"A".repeat(43)}`;

describe("generateApiKey", () => {
  it("makes a random smt_ key with its prefix and hash", () => {
    const made = generateApiKey();
    expect(made.key).toMatch(/^smt_[A-Za-z0-9_-]{43}$/);
    expect(made.prefix).toBe(made.key.slice(0, 8));
    expect(made.hash).toBe(hashApiKey(made.key));
  });

  it("never repeats a key", () => {
    const keys = new Set(Array.from({ length: 200 }, () => generateApiKey().key));
    expect(keys.size).toBe(200);
  });
});

describe("hashApiKey", () => {
  it("gives the SHA-256 hash as 64 hex characters", () => {
    expect(hashApiKey("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("bearerKey", () => {
  it("reads the key from a Bearer header", () => {
    expect(bearerKey(`Bearer ${key}`)).toBe(key);
    expect(bearerKey(`bearer   ${key}  `)).toBe(key);
  });

  it.each([
    ["no header", null],
    ["an empty header", ""],
    ["another scheme", `Basic ${key}`],
    ["no scheme", key],
    ["a key without the prefix", `Bearer ${"A".repeat(47)}`],
    ["a short key", `Bearer smt_${"A".repeat(42)}`],
    ["a long key", `Bearer smt_${"A".repeat(44)}`],
    ["odd characters", `Bearer smt_${"A".repeat(42)}!`],
    ["two keys", `Bearer ${key} ${key}`],
  ])("returns null for %s", (_label, header) => {
    expect(bearerKey(header)).toBeNull();
  });
});

describe("resolveApiKey", () => {
  it("looks the key up by its hash and returns the owner", async () => {
    const { db, calls } = fakeDb({ data: userId });
    expect(await resolveApiKey(db, `Bearer ${key}`)).toBe(userId);
    expect(calls).toEqual([["rpc", "resolve_api_key", { p_key_hash: hashApiKey(key) }]]);
  });

  it("returns null for an unknown or revoked key", async () => {
    const { db } = fakeDb({ data: null });
    expect(await resolveApiKey(db, `Bearer ${key}`)).toBeNull();
  });

  it("doesn't ask the database about a malformed header", async () => {
    const { db, calls } = fakeDb({ data: userId });
    expect(await resolveApiKey(db, "Bearer nope")).toBeNull();
    expect(calls).toEqual([]);
  });

  it("reports a failed lookup", async () => {
    const { db } = fakeDb({ error: { message: "boom" } });
    await expect(resolveApiKey(db, `Bearer ${key}`)).rejects.toThrow("resolveApiKey failed: boom");
  });
});
