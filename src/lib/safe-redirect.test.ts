import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/safe-redirect";

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/")).toBe("/");
    expect(safeNextPath("/journal?day=2026-12-13")).toBe("/journal?day=2026-12-13");
  });

  it.each([
    null,
    undefined,
    "",
    "journal",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
  ])("falls back to / for %j", (value) => {
    expect(safeNextPath(value)).toBe("/");
  });
});
