import "server-only";
import { importJWK, type JWK, SignJWT } from "jose";
import { z } from "zod";

// Requests made with a personal access key have no Supabase session. So that
// row-level security still applies to them, the server signs a short-lived
// token for the key's owner with a private key the Supabase project trusts
// (imported on its JWT signing keys page). This file is the only code that
// reads that key, and it can only make one kind of token:
//
// - role "authenticated" and sub = the key's owner, never anything else;
// - "via": "api_key", which the database uses to keep such tokens away from
//   the user's keys (see the key_token_limits migration);
// - valid for one minute: each request gets a fresh one.

export const TOKEN_LIFETIME_SECONDS = 60;

const ENV_NAME = "SUPABASE_JWT_PRIVATE_KEY";

/** An ES256 (P-256) private key as a JWK, with the kid it was imported under. */
const privateJwk = z.object({
  kty: z.literal("EC"),
  crv: z.literal("P-256"),
  d: z.string().min(1),
  x: z.string().min(1),
  y: z.string().min(1),
  kid: z.string().min(1),
});

export type SigningKey = { kid: string; key: CryptoKey };

/**
 * Reads and checks the signing key from the environment. Throws a message
 * that names the setting but never echoes its value.
 */
export async function loadSigningKey(raw = process.env[ENV_NAME]): Promise<SigningKey> {
  if (!raw) throw new Error(`${ENV_NAME} is not set. See docs/claude-connector.md.`);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`${ENV_NAME} is not valid JSON. It should be an ES256 private JWK.`);
  }
  const jwk = privateJwk.safeParse(parsed);
  if (!jwk.success) {
    throw new Error(`${ENV_NAME} must be an ES256 (P-256) private JWK with a kid.`);
  }
  const key = await importJWK({ ...jwk.data, alg: "ES256" } satisfies JWK, "ES256");
  if (!(key instanceof CryptoKey)) throw new Error(`${ENV_NAME} could not be loaded.`);
  return { kid: jwk.data.kid, key };
}

let cached: Promise<SigningKey> | undefined;

/** The signing key, read once per server instance. */
function signingKey(): Promise<SigningKey> {
  cached ??= loadSigningKey().catch((error: unknown) => {
    cached = undefined;
    throw error;
  });
  return cached;
}

/**
 * A one-minute Supabase token for `userId`, for a request made with one of
 * their personal access keys. Only ever role "authenticated".
 */
export async function mintKeyToken(
  userId: string,
  { key = signingKey(), now = new Date() }: { key?: Promise<SigningKey>; now?: Date } = {},
): Promise<string> {
  const { kid, key: privateKey } = await key;
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({ role: "authenticated", via: "api_key" })
    .setProtectedHeader({ alg: "ES256", kid, typ: "JWT" })
    .setSubject(z.uuid().parse(userId))
    .setAudience("authenticated")
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + TOKEN_LIFETIME_SECONDS)
    .sign(privateKey);
}
