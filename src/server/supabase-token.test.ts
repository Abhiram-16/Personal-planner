import { decodeProtectedHeader, exportJWK, generateKeyPair, jwtVerify } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { loadSigningKey, mintKeyToken, TOKEN_LIFETIME_SECONDS } from "@/server/supabase-token";

const userId = "00000000-0000-4000-8000-00000000000a";
let privateJwk: Record<string, unknown>;
let publicKey: CryptoKey;

beforeAll(async () => {
  const pair = await generateKeyPair("ES256", { extractable: true });
  privateJwk = { ...(await exportJWK(pair.privateKey)), kid: "test-kid" };
  publicKey = pair.publicKey;
});

describe("mintKeyToken", () => {
  it("signs a one-minute authenticated token for the key's owner, marked as from a key", async () => {
    const now = new Date("2026-12-27T09:00:00Z");
    const token = await mintKeyToken(userId, {
      key: loadSigningKey(JSON.stringify(privateJwk)),
      now,
    });

    expect(decodeProtectedHeader(token)).toEqual({ alg: "ES256", kid: "test-kid", typ: "JWT" });
    const { payload } = await jwtVerify(token, publicKey, { currentDate: now });
    const issuedAt = now.getTime() / 1000;
    expect(payload).toEqual({
      sub: userId,
      role: "authenticated",
      aud: "authenticated",
      via: "api_key",
      iat: issuedAt,
      exp: issuedAt + TOKEN_LIFETIME_SECONDS,
    });
  });

  it("expires after a minute", async () => {
    const now = new Date("2026-12-27T09:00:00Z");
    const token = await mintKeyToken(userId, {
      key: loadSigningKey(JSON.stringify(privateJwk)),
      now,
    });
    await expect(
      jwtVerify(token, publicKey, { currentDate: new Date("2026-12-27T09:01:01Z") }),
    ).rejects.toThrow(/exp/);
  });

  it("refuses anything but a user id as the subject", async () => {
    const key = loadSigningKey(JSON.stringify(privateJwk));
    await expect(mintKeyToken("service_role", { key })).rejects.toThrow();
    await expect(mintKeyToken("", { key })).rejects.toThrow();
  });
});

describe("loadSigningKey", () => {
  it.each([
    ["missing", undefined, /not set/],
    ["empty", "", /not set/],
    ["not JSON", "not a key at all", /not valid JSON/],
    ["a shared secret", JSON.stringify({ kty: "oct", k: "c2VjcmV0", kid: "x" }), /ES256/],
  ])("rejects a key that is %s", async (_label, raw, message) => {
    await expect(loadSigningKey(raw)).rejects.toThrow(message);
  });

  it("rejects a public key, a key without a kid, and another curve", async () => {
    const without = (field: string) =>
      Object.fromEntries(Object.entries(privateJwk).filter(([name]) => name !== field));
    for (const raw of [without("d"), without("kid"), { ...privateJwk, crv: "P-384" }]) {
      await expect(loadSigningKey(JSON.stringify(raw))).rejects.toThrow(/ES256/);
    }
  });

  it("never repeats the key's value in an error", async () => {
    const leaky = JSON.stringify({ ...privateJwk, crv: "P-384" });
    const error = await loadSigningKey(leaky).catch((e: Error) => e.message);
    expect(error).not.toContain(String(privateJwk.d));
  });
});
