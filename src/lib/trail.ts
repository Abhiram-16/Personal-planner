/**
 * The zigzag trail up the mountain, in the scene's 900 x 380 coordinates:
 * from the foot of the peak (left) to just under the summit.
 */
export const TRAIL: readonly (readonly [number, number])[] = [
  [500, 352],
  [800, 320],
  [560, 276],
  [760, 232],
  [590, 190],
  [700, 148],
  [640, 84],
];

export const SUMMIT: readonly [number, number] = [640, 70];

/**
 * `count` points spread evenly along the trail by distance walked, so steps
 * are the same distance apart however the zigzag bends. The last point is
 * the top of the trail.
 */
export function trailPoints(count: number): [number, number][] {
  if (count <= 0) return [];
  const segments = TRAIL.slice(1).map((to, i) => {
    const from = TRAIL[i]!;
    return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
  });
  const total = segments.reduce((sum, s) => sum + s.length, 0);

  return Array.from({ length: count }, (_, k) => {
    let along = (total * (k + 1)) / count;
    for (const { from, to, length } of segments) {
      if (along <= length + 1e-6) {
        const f = along / length;
        return [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f];
      }
      along -= length;
    }
    const last = TRAIL[TRAIL.length - 1]!;
    return [last[0], last[1]];
  });
}
