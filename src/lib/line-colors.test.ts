import { describe, expect, it } from "vitest";
import { AREA_COLORS } from "@/lib/area-colors";
import { contrast, LINE_MIX, mixHex } from "@/lib/colors";
import { BACKGROUNDS } from "@/lib/theme";

const CLIMB = "#ff6a3d"; // --acc in globals.css
const GLASS_INK = "#16252e"; // .glass text colour
const GLASS_WHITE = 0.85; // .glass background opacity
const GLASS_RING_MIX = 0.78; // --acc-glass
const NIGHT_SKY = "#0e1a2b"; // the darkest sky the glass sits on

describe("mixHex", () => {
  it("mixes like CSS color-mix in srgb", () => {
    expect(mixHex("#ffffff", "#000000", 0.5)).toBe("#808080");
    expect(mixHex("#ff6a3d", "#1d1a17", 1)).toBe("#ff6a3d");
    expect(mixHex("#ff6a3d", "#1d1a17", 0)).toBe("#1d1a17");
  });
});

// Thin lines and rings (week rings, area bars, the Now line, flags) must
// reach 3:1 against the surfaces they're drawn on (WCAG 1.4.11).
const lines = Object.entries(BACKGROUNDS).flatMap(([name, bg]) =>
  [CLIMB, ...AREA_COLORS].flatMap((color) =>
    (["light", "dark"] as const).map((mode) => ({ name, color, mode, s: bg[mode] })),
  ),
);

describe.each(lines)("$color as a line on $name, $mode", ({ color, mode, s }) => {
  const drawn = mode === "light" ? mixHex(color, s.ink, LINE_MIX) : color;
  it.each([
    ["cards", s.card],
    ["the frame", s.bg],
  ])("stands out on %s", (_label, surface) => {
    expect(contrast(drawn, surface)).toBeGreaterThanOrEqual(3);
  });
});

describe("the climb ring on the mountain's glass", () => {
  const ring = mixHex(CLIMB, GLASS_INK, GLASS_RING_MIX);
  it.each([
    ["a day sky", "#ffffff"],
    ["the night sky", NIGHT_SKY],
  ])("stands out over %s", (_label, sky) => {
    const glass = mixHex("#ffffff", sky, GLASS_WHITE);
    expect(contrast(ring, glass)).toBeGreaterThanOrEqual(3);
    expect(contrast(GLASS_INK, glass)).toBeGreaterThanOrEqual(4.5);
  });
});
