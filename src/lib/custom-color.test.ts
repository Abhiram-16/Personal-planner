import { describe, expect, it } from "vitest";
import { contrast } from "@/lib/colors";
import { checkCustomColor, hexToHsl, hslToHex } from "@/lib/custom-color";
import { BACKGROUNDS, type Brand, type Mode } from "@/lib/theme";

/** The same rules theme.test.ts applies to Summit's own palettes. */
function expectReadable(brand: Record<Mode, Brand>) {
  for (const mode of ["light", "dark"] as const) {
    const b = brand[mode];
    expect(contrast(b.onPrimary, b.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(b.softInk, b.soft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(b.railInk, b.rail)).toBeGreaterThanOrEqual(3);
    for (const bg of Object.values(BACKGROUNDS)) {
      expect(contrast(b.primary, bg[mode].card)).toBeGreaterThanOrEqual(3);
      expect(contrast(b.primary, bg[mode].bg)).toBeGreaterThanOrEqual(3);
      expect(contrast(b.softInk, bg[mode].card)).toBeGreaterThanOrEqual(4.5);
    }
  }
}

describe("hexToHsl and hslToHex", () => {
  it.each(["#b8502a", "#2f6b4a", "#000000", "#ffffff", "#7a5af5", "#808080"])(
    "round-trips %s",
    (hex) => expect(hslToHex(hexToHsl(hex))).toBe(hex),
  );
});

describe("checkCustomColor", () => {
  it("accepts a readable colour and keeps it as the light primary", () => {
    const result = checkCustomColor("#2F6B4A");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.brand.light.primary).toBe("#2f6b4a");
    expectReadable(result.brand);
  });

  it("refuses a colour too light for buttons and suggests a darker shade", () => {
    const result = checkCustomColor("#ffd27a");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toMatch(/Too light/);
    expect(result.suggestion).not.toBeNull();
    const suggested = checkCustomColor(result.suggestion!);
    expect(suggested.ok).toBe(true);
    // Same hue, so it still looks like the colour that was picked.
    expect(Math.abs(hexToHsl(result.suggestion!).h - hexToHsl("#ffd27a").h)).toBeLessThan(3);
  });

  it.each(["", "red", "#12345", "#gggggg"])("refuses %j without a suggestion", (input) => {
    expect(checkCustomColor(input)).toMatchObject({ ok: false, suggestion: null });
  });

  // Every accepted colour, and every suggestion, passes every rule.
  const grid = [0, 30, 60, 90, 150, 210, 270, 330].flatMap((h) =>
    [20, 35, 50, 65, 80].flatMap((l) => [30, 90].map((s) => hslToHex({ h, s, l }))),
  );
  it.each(grid)("%s is readable or comes with a readable suggestion", (hex) => {
    const result = checkCustomColor(hex);
    if (result.ok) {
      expectReadable(result.brand);
    } else {
      expect(result.suggestion).not.toBeNull();
      const suggested = checkCustomColor(result.suggestion!);
      expect(suggested.ok).toBe(true);
      if (suggested.ok) expectReadable(suggested.brand);
    }
  });
});
