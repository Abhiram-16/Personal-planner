import { describe, expect, it } from "vitest";
import { firstName } from "@/lib/names";

describe("firstName", () => {
  it("takes the first word", () => {
    expect(firstName("Abhiram Gadapa")).toBe("Abhiram");
  });

  it("handles extra spaces and a single name", () => {
    expect(firstName("  Abhiram  ")).toBe("Abhiram");
  });

  it("returns null for missing or blank names", () => {
    expect(firstName(null)).toBeNull();
    expect(firstName(undefined)).toBeNull();
    expect(firstName("   ")).toBeNull();
  });
});
