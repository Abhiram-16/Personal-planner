import { describe, expect, it } from "vitest";
import { lightPosition, skyAt } from "@/lib/sky";

describe("skyAt", () => {
  it("matches the design colours at their pinned hours", () => {
    expect(skyAt(7)).toMatchObject({ top: "#ffd9b8", bottom: "#cfe3f2", night: 0 });
    expect(skyAt(13)).toMatchObject({ top: "#bcdcf0", bottom: "#e8f3fa", night: 0 });
    expect(skyAt(18.5)).toMatchObject({ top: "#f4a98c", bottom: "#c9b6dd", night: 0 });
    expect(skyAt(23)).toMatchObject({ top: "#0e1a2b", bottom: "#24324a", night: 1 });
    expect(skyAt(3)).toMatchObject({ top: "#0e1a2b", night: 1 });
  });

  it("blends between looks instead of jumping", () => {
    const halfwayToNight = skyAt(19.5);
    expect(halfwayToNight.night).toBeCloseTo(0.5);
    expect(halfwayToNight.top).not.toBe("#f4a98c");
    expect(halfwayToNight.top).not.toBe("#0e1a2b");
  });

  it("changes only a little from one minute to the next", () => {
    for (let m = 0; m < 24 * 60; m += 1) {
      const a = skyAt(m / 60);
      const b = skyAt((m + 1) / 60);
      expect(Math.abs(a.night - b.night)).toBeLessThan(0.02);
    }
  });

  it("wraps around midnight and accepts any number", () => {
    expect(skyAt(24)).toEqual(skyAt(0));
    expect(skyAt(-1)).toEqual(skyAt(23));
  });
});

describe("lightPosition", () => {
  it("keeps the sun in the right of the scene, highest around midday", () => {
    const morning = lightPosition(7, skyAt(7));
    const noon = lightPosition(12.75, skyAt(12.75));
    expect(noon.y).toBeLessThan(morning.y);
    for (const p of [morning, noon]) {
      expect(p.x).toBeGreaterThan(760);
      expect(p.x).toBeLessThan(900);
    }
  });

  it("puts the moon high at night", () => {
    expect(lightPosition(23, skyAt(23))).toEqual({ x: 830, y: 80 });
  });
});
