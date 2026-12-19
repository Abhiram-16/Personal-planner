import { describe, expect, it } from "vitest";
import { contrast, inkOn } from "@/lib/colors";

describe("contrast", () => {
  it("matches the WCAG extremes", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrast("#777777", "#777777")).toBeCloseTo(1);
  });
});

describe("inkOn", () => {
  it("uses white on dark area colours and ink on light ones", () => {
    expect(inkOn("#7a5af5")).toBe("#ffffff"); // violet: white 4.56, ink 3.80
    expect(inkOn("#8a6d55")).toBe("#ffffff"); // brown: white 4.77, ink 3.63
    expect(inkOn("#e0a100")).toBe("#1d1a17"); // amber: white 2.27, ink 7.64
    expect(inkOn("#ff6a3d")).toBe("#1d1a17"); // coral: white 2.85, ink 6.09
  });

  it("always picks at least 3:1 for every area colour", () => {
    const areas = [
      "#ff6a3d",
      "#1f9e8f",
      "#7a5af5",
      "#e0a100",
      "#2f7fd8",
      "#e0457b",
      "#4c9a2a",
      "#8a6d55",
    ];
    for (const colour of areas) {
      expect(contrast(inkOn(colour), colour), colour).toBeGreaterThanOrEqual(3);
    }
  });
});
