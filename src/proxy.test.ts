import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/session", () => ({ updateSession: vi.fn() }));
const { isPublicPath } = await import("@/proxy");

describe("isPublicPath", () => {
  it.each(["/login", "/manifest.webmanifest", "/auth/callback", "/api/mcp"])(
    "lets anyone open %s",
    (path) => expect(isPublicPath(path)).toBe(true),
  );

  it.each(["/", "/journal", "/settings", "/manifest.webmanifest/x", "/loginx"])(
    "asks for sign-in on %s",
    (path) => expect(isPublicPath(path)).toBe(false),
  );
});
