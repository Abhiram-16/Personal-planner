import { describe, expect, it } from "vitest";
import { TRAIL, trailPoints } from "@/lib/trail";

const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe("trailPoints", () => {
  it("returns nothing for no steps", () => {
    expect(trailPoints(0)).toEqual([]);
  });

  it("puts the last step at the top of the trail", () => {
    const top = TRAIL[TRAIL.length - 1]!;
    for (const n of [1, 2, 7, 13, 40]) {
      const last = trailPoints(n).at(-1)!;
      expect(last[0]).toBeCloseTo(top[0]);
      expect(last[1]).toBeCloseTo(top[1]);
    }
  });

  it("spaces steps evenly along the path", () => {
    // Along a straight stretch, neighbours are the same distance apart.
    const pts = trailPoints(60);
    const gaps = pts.slice(1, 6).map((p, i) => dist(p, pts[i]!));
    for (const gap of gaps) expect(gap).toBeCloseTo(gaps[0]!, 5);
  });

  it("climbs: each step is no lower than the one before", () => {
    const pts = trailPoints(20);
    for (let i = 1; i < pts.length; i++) expect(pts[i]![1]).toBeLessThanOrEqual(pts[i - 1]![1]);
  });
});
