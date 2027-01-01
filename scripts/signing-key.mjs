// Makes the private key the server uses to sign short-lived Supabase tokens
// for personal access keys, and keeps it out of sight:
//
//   npm run signing-key:new   writes a new ES256 key into .env.local (git-ignored)
//   npm run signing-key:copy  copies it to the clipboard, to paste into Supabase and Vercel
//
// The key is never printed. See docs/claude-connector.md for the full setup.

import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { exportJWK, generateKeyPair } from "jose";

const FILE = ".env.local";
const NAME = "SUPABASE_JWT_PRIVATE_KEY";
const line = new RegExp(`^${NAME}=.*$`, "m");

const env = existsSync(FILE) ? readFileSync(FILE, "utf8") : "";
const command = process.argv[2];

if (command === "new") {
  if (line.test(env) && !process.argv.includes("--replace")) {
    console.error(`${FILE} already has ${NAME}. Add --replace to make a new one.`);
    process.exit(1);
  }
  const { privateKey } = await generateKeyPair("ES256", { extractable: true });
  const jwk = {
    ...(await exportJWK(privateKey)),
    kid: randomUUID(),
    alg: "ES256",
    use: "sig",
  };
  const entry = `${NAME}='${JSON.stringify(jwk)}'`;
  const next = line.test(env)
    ? env.replace(line, entry)
    : `${env}${env.endsWith("\n") || env === "" ? "" : "\n"}${entry}\n`;
  writeFileSync(FILE, next);
  chmodSync(FILE, 0o600); // only your account can read it
  console.log(`Wrote a new ES256 key (kid ${jwk.kid}) to ${FILE}. It was not printed.`);
  console.log("Next: npm run signing-key:copy, then import it in Supabase (see the docs).");
} else if (command === "copy") {
  const value = env
    .match(line)?.[0]
    .slice(NAME.length + 1)
    .replace(/^'|'$/g, "");
  if (!value) {
    console.error(`No ${NAME} in ${FILE}. Run npm run signing-key:new first.`);
    process.exit(1);
  }
  execFileSync("pbcopy", { input: value });
  console.log("Copied the private key to the clipboard. Paste it, then copy something else.");
} else {
  console.error("Usage: node scripts/signing-key.mjs new [--replace] | copy");
  process.exit(1);
}
