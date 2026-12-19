import { describe, expect, it } from "vitest";
import { dayPart, greeting } from "@/lib/greeting";

describe("dayPart", () => {
  it.each([
    [5, "morning"],
    [11, "morning"],
    [12, "afternoon"],
    [16, "afternoon"],
    [17, "evening"],
    [23, "evening"],
    [0, "evening"],
    [4, "evening"],
  ] as const)("hour %i is %s", (hour, part) => {
    expect(dayPart(hour)).toBe(part);
  });
});

describe("greeting", () => {
  it("greets without a name", () => {
    expect(greeting(8)).toBe("Good morning");
  });

  it("adds a trimmed name", () => {
    expect(greeting(14, "  Abhiram ")).toBe("Good afternoon, Abhiram");
  });

  it("ignores a blank name", () => {
    expect(greeting(20, "   ")).toBe("Good evening");
  });
});
