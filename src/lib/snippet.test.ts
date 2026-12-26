import { describe, expect, it } from "vitest";
import { likePattern, snippet } from "@/lib/snippet";

describe("snippet", () => {
  it("returns short text whole, with spaces tidied", () => {
    expect(snippet("Ran 5k\nfelt good", "ran")).toBe("Ran 5k felt good");
  });

  it("cuts long text around the match", () => {
    const text = `${"a ".repeat(60)}the summit was clear ${"b ".repeat(60)}`;
    const piece = snippet(text, "SUMMIT", 40);
    expect(piece).toContain("summit");
    expect(piece.startsWith("…")).toBe(true);
    expect(piece.endsWith("…")).toBe(true);
    expect(piece.length).toBeLessThanOrEqual(42);
  });

  it("starts at the beginning when nothing matches", () => {
    const piece = snippet("x".repeat(100), "zzz", 20);
    expect(piece).toBe(`${"x".repeat(20)}…`);
  });

  it("keeps the end of the text when the match is near it", () => {
    const piece = snippet(`${"a".repeat(100)} end`, "end", 20);
    expect(piece.endsWith("end")).toBe(true);
  });
});

describe("likePattern", () => {
  it("wraps the text and escapes wildcards", () => {
    expect(likePattern("gym")).toBe("%gym%");
    expect(likePattern("50%_off\\")).toBe("%50\\%\\_off\\\\%");
  });
});
