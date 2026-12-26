/** WCAG relative luminance of a #rrggbb colour. */
export function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** WCAG contrast ratio between two #rrggbb colours, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const WHITE = "#ffffff";
const INK = "#1d1a17";

/** White or ink, whichever reads better on `background` (e.g. a tick mark on an area colour). */
export function inkOn(background: string): string {
  return contrast(WHITE, background) >= contrast(INK, background) ? WHITE : INK;
}

/**
 * Mixes two #rrggbb colours like CSS `color-mix(in srgb, a p, b)`: `p` (0 to
 * 1) is how much of `a` to keep.
 */
export function mixHex(a: string, b: string, p: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) =>
      Math.round(channel(a, i) * p + channel(b, i) * (1 - p))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/**
 * How much of a colour to keep when it's drawn as a thin line or ring on a
 * card in light mode; the rest is the theme's text colour. Some area colours
 * (coral, amber) are too light on white for a thin line, and this brings all
 * of them to 3:1. Dark mode keeps them as they are. Matches --line-mix in
 * globals.css.
 */
export const LINE_MIX = 0.77;

/** A colour as a thin line or ring on a card: deepened in light mode only. */
export const lineColor = (color: string) =>
  `color-mix(in srgb, ${color} var(--line-mix), var(--ink))`;
