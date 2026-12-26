import { contrast, inkOn } from "@/lib/colors";
import { BACKGROUNDS, type Brand, type Mode } from "@/lib/theme";

/**
 * A custom brand colour. The colour the user picks is the light theme's
 * primary as is, so it must pass the same checks as Summit's own palettes:
 * button text on it at WCAG AA (4.5:1), and the button itself standing out
 * from every card at 3:1. Everything else (rail, tints, the dark theme's
 * shades) is derived from its hue and checked too.
 */

const TEXT = 4.5;
const UI = 3;

type Hsl = { h: number; s: number; l: number };

export function hexToHsl(hex: string): Hsl {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === r
      ? ((g - b) / d + (g < b ? 6 : 0)) * 60
      : max === g
        ? ((b - r) / d + 2) * 60
        : ((r - g) / d + 4) * 60;
  return { h, s: s * 100, l: l * 100 };
}

export function hslToHex({ h, s, l }: Hsl): string {
  const sat = s / 100;
  const light = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) => light - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return `#${[0, 8, 4]
    .map((n) =>
      Math.round(f(n) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** Every surface a button or a focus ring sits on: each background's cards and frame. */
const surfaces = (mode: Mode) =>
  Object.values(BACKGROUNDS).flatMap((b) => [b[mode].card, b[mode].bg]);
const cards = (mode: Mode) => Object.values(BACKGROUNDS).map((b) => b[mode].card);

/** True when a button of this colour reads well and stands out in this mode. */
function primaryPasses(hex: string, mode: Mode): boolean {
  return contrast(inkOn(hex), hex) >= TEXT && surfaces(mode).every((s) => contrast(hex, s) >= UI);
}

/**
 * The shade of `hsl`'s hue and saturation, with lightness as close to
 * `target` as possible, that passes `test`. Null if none does.
 */
function nearestShade(hsl: Hsl, target: number, test: (hex: string) => boolean): string | null {
  for (let step = 0; step <= 100; step += 0.5) {
    for (const l of [target - step, target + step]) {
      if (l < 0 || l > 100) continue;
      const hex = hslToHex({ ...hsl, l });
      if (test(hex)) return hex;
    }
  }
  return null;
}

export type ColorCheck =
  | { ok: true; brand: Record<Mode, Brand> }
  | { ok: false; reason: string; suggestion: string | null };

/** Checks a custom colour and, if it passes, builds the full brand from it. */
export function checkCustomColor(input: string): ColorCheck {
  const hex = input.toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(hex)) {
    return { ok: false, reason: "Use a colour like #2f6b4a.", suggestion: null };
  }
  const hsl = hexToHsl(hex);
  if (!primaryPasses(hex, "light")) {
    const tooLight = surfaces("light").some((s) => contrast(hex, s) < UI);
    return {
      ok: false,
      reason: tooLight
        ? "Too light: buttons in this colour would fade into the cards."
        : "Text on buttons in this colour would be hard to read.",
      suggestion: nearestShade(hsl, hsl.l, (c) => primaryPasses(c, "light")),
    };
  }
  const brand = buildBrand(hex, hsl);
  return brand
    ? { ok: true, brand }
    : { ok: false, reason: "This colour can't be made readable.", suggestion: null };
}

function buildBrand(primary: string, hsl: Hsl): Record<Mode, Brand> | null {
  const tint = { ...hsl, s: Math.min(hsl.s, 60) };
  const deep = { ...hsl, s: Math.min(hsl.s, 45) };
  const lightSoft = hslToHex({ ...tint, l: 93 });
  const darkSoft = hslToHex({ ...deep, l: 15 });
  const white = "#ffffff";

  const darkPrimary = nearestShade(hsl, 70, (c) => primaryPasses(c, "dark"));
  const lightRail = nearestShade(hsl, hsl.l + 6, (c) => contrast(white, c) >= UI);
  const darkRail = nearestShade(hsl, 36, (c) => contrast(white, c) >= UI);
  // Tint text is also used on cards (as error and hint text), so it must read on both.
  const readsOn = (mode: Mode, soft: string) => (c: string) =>
    [soft, ...cards(mode)].every((s) => contrast(c, s) >= TEXT);
  const lightSoftInk = nearestShade(hsl, 30, readsOn("light", lightSoft));
  const darkSoftInk = nearestShade(tint, 75, readsOn("dark", darkSoft));
  if (!darkPrimary || !lightRail || !darkRail || !lightSoftInk || !darkSoftInk) return null;

  return {
    light: {
      primary,
      onPrimary: inkOn(primary),
      rail: lightRail,
      railInk: white,
      soft: lightSoft,
      softInk: lightSoftInk,
    },
    dark: {
      primary: darkPrimary,
      onPrimary: inkOn(darkPrimary),
      rail: darkRail,
      railInk: white,
      soft: darkSoft,
      softInk: darkSoftInk,
    },
  };
}
