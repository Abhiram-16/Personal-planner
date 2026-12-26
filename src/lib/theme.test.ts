import { describe, expect, it } from "vitest";
import { contrast } from "@/lib/colors";
import { BACKGROUNDS, type Mode, PALETTES, themeCss } from "@/lib/theme";

const AA = 4.5; // body text
const UI = 3; // icons, controls, large text

const combos = Object.entries(BACKGROUNDS).flatMap(([bgName, bg]) =>
  Object.entries(PALETTES).flatMap(([palName, pal]) =>
    (["light", "dark"] as Mode[]).map((mode) => ({
      name: `${bgName} + ${palName}, ${mode}`,
      s: bg[mode],
      b: pal[mode],
    })),
  ),
);

describe.each(combos)("$name", ({ s, b }) => {
  it.each([
    ["ink on cards", () => contrast(s.ink, s.card), AA],
    ["ink on the frame", () => contrast(s.ink, s.bg), AA],
    ["muted text on cards", () => contrast(s.mute, s.card), AA],
    ["muted text on quiet fills", () => contrast(s.mute, s.card2), AA],
    ["muted text on the frame", () => contrast(s.mute, s.bg), AA],
    ["button text on primary", () => contrast(b.onPrimary, b.primary), AA],
    ["soft tint text", () => contrast(b.softInk, b.soft), AA],
    ["rail icons", () => contrast(b.railInk, b.rail), UI],
    ["primary buttons stand out from cards", () => contrast(b.primary, s.card), UI],
    ["the focus ring shows on cards", () => contrast(b.primary, s.card), UI],
    ["the focus ring shows on the frame", () => contrast(b.primary, s.bg), UI],
    ["tint text (errors, hints) on cards", () => contrast(b.softInk, s.card), AA],
  ] as const)("%s", (_label, ratio, minimum) => {
    expect(ratio()).toBeGreaterThanOrEqual(minimum);
  });
});

describe("themeCss", () => {
  it("writes light defaults on :root and dark under data-theme", () => {
    const css = themeCss();
    expect(css).toContain(":root{color-scheme:light;--page:#e7dfd6;");
    expect(css).toContain(':root[data-theme="dark"]{color-scheme:dark;');
    expect(css).toContain("--on-primary:#ffffff;");
    expect(css).toContain('[data-palette="ember"]');
  });
});
