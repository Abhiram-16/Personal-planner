import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// A guard against committing a secret: every file git tracks (or is about to)
// is scanned for things that must only ever live in .env.local or Vercel.

const root = join(import.meta.dirname, "..");

const PATTERNS: [string, RegExp][] = [
  ["a PEM private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["a private JWK", /"d"\s*:\s*"[A-Za-z0-9_-]{20,}"/],
  ["a Supabase secret key", /sb_secret_[A-Za-z0-9_-]{10,}/],
  ["a Summit access key", /smt_[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/],
];

/** Files git tracks plus new ones not ignored, so a staged secret is caught too. */
function trackedFiles(): string[] {
  const out = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    {
      cwd: root,
      encoding: "utf8",
    },
  );
  return out.split("\0").filter(Boolean);
}

describe("the repository", () => {
  it("holds no private keys or secret keys", () => {
    const found: string[] = [];
    for (const file of trackedFiles()) {
      if (file === "tests/no-secrets.test.ts" || file.endsWith(".png") || file.endsWith(".ico")) {
        continue;
      }
      let text: string;
      try {
        text = readFileSync(join(root, file), "utf8");
      } catch {
        continue; // deleted but not yet staged
      }
      for (const [what, pattern] of PATTERNS) {
        if (pattern.test(text)) found.push(`${file}: ${what}`);
      }
    }
    expect(found).toEqual([]);
  });
});
