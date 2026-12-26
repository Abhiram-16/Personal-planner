import { checkCustomColor } from "@/lib/custom-color";
import {
  BACKGROUNDS,
  type BackgroundName,
  type Brand,
  type Mode,
  PALETTES,
  type PaletteName,
  vars,
} from "@/lib/theme";
import { isThemePref, setThemePref, type ThemePref } from "@/lib/theme-pref";

/**
 * How Summit looks for one user: saved on their profile so it follows them
 * across devices, and mirrored in cookies so a tiny script in <head> applies
 * it before the first paint (no flash of the default theme).
 */

/** Text sizes. There is no smaller size: nothing in Summit goes under 13px. */
export const TEXT_SIZES = ["m", "l", "xl"] as const;
export const GLOWS = ["off", "soft", "normal", "strong"] as const;

export type TextSize = (typeof TEXT_SIZES)[number];
export type Glow = (typeof GLOWS)[number];
export type PaletteChoice = PaletteName | "custom";

export type Appearance = {
  theme: ThemePref;
  palette: PaletteChoice;
  background: BackgroundName;
  textSize: TextSize;
  glow: Glow;
  /** The custom brand colour; used when palette is "custom". */
  customColor: string | null;
};

export const DEFAULT_APPEARANCE: Appearance = {
  theme: "system",
  palette: "ember",
  background: "stone",
  textSize: "m",
  glow: "normal",
  customColor: null,
};

export const PALETTE_NAMES = Object.keys(PALETTES) as PaletteName[];
export const BACKGROUND_NAMES = Object.keys(BACKGROUNDS) as BackgroundName[];

export const LOOK_COOKIE = "look";
/** Fired after applyAppearance changes the look. */
export const LOOK_EVENT = "summit:look";
export const BRAND_COOKIE = "brand";

const BRAND_KEYS = ["primary", "onPrimary", "rail", "railInk", "soft", "softInk"] as const;

/** "ember.stone.m.normal": everything but the theme, which has its own cookie. */
export const lookCookie = (a: Appearance) => `${a.palette}.${a.background}.${a.textSize}.${a.glow}`;

/** A custom brand as 12 hex colours (light, then dark), without the #. */
export const brandCookie = (brand: Record<Mode, Brand>) =>
  (["light", "dark"] as const)
    .flatMap((mode) => BRAND_KEYS.map((key) => brand[mode][key].slice(1)))
    .join(".");

/** CSS for a custom palette, in the same form as theme.ts writes the others. */
export function brandCss(brand: Record<Mode, Brand>): string {
  return (
    `:root[data-palette="custom"]{${vars(brand.light)}}` +
    `:root[data-theme="dark"][data-palette="custom"]{${vars(brand.dark)}}`
  );
}

/**
 * Runs in <head> after the theme script. Reads the look and brand cookies and
 * sets data-palette, data-background, data-text and data-glow, plus a custom
 * palette's colours. Keep it tiny and dependency-free.
 */
export const LOOK_SCRIPT = `(function(){try{var d=document.documentElement,c=document.cookie,m=c.match(/(?:^|; )${LOOK_COOKIE}=([a-z]{2,20})\\.([a-z]{2,20})\\.(m|l|xl)\\.(off|soft|normal|strong)(?:;|$)/);if(!m)return;d.dataset.palette=m[1];d.dataset.background=m[2];d.dataset.text=m[3];d.dataset.glow=m[4];var b=c.match(/(?:^|; )${BRAND_COOKIE}=((?:[0-9a-f]{6}\\.){11}[0-9a-f]{6})(?:;|$)/);if(m[1]!=="custom"||!b)return;var h=b[1].split("."),k=${JSON.stringify(BRAND_KEYS.map((key) => key.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`)))},v=function(o){var s="";for(var i=0;i<6;i++)s+="--"+k[i]+":#"+h[o+i]+";";return s},e=document.createElement("style");e.id="custom-brand";e.textContent=':root[data-palette="custom"]{'+v(0)+'}:root[data-theme="dark"][data-palette="custom"]{'+v(6)+"}";document.head.appendChild(e)}catch(e){}})();`;

const YEAR = 31536000;
const setCookie = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax`;
};

/** Applies an appearance at once and saves it in this browser's cookies. */
export function applyAppearance(a: Appearance): void {
  const brand = a.palette === "custom" && a.customColor ? checkCustomColor(a.customColor) : null;
  const look = brand?.ok ? a : { ...a, palette: a.palette === "custom" ? "ember" : a.palette };

  if (isThemePref(look.theme)) setThemePref(look.theme);
  const d = document.documentElement.dataset;
  d.palette = look.palette;
  d.background = look.background;
  d.text = look.textSize;
  d.glow = look.glow;
  setCookie(LOOK_COOKIE, lookCookie(look));

  document.getElementById("custom-brand")?.remove();
  if (brand?.ok) {
    setCookie(BRAND_COOKIE, brandCookie(brand.brand));
    const style = document.createElement("style");
    style.id = "custom-brand";
    style.textContent = brandCss(brand.brand);
    document.head.appendChild(style);
  } else {
    document.cookie = `${BRAND_COOKIE}=; path=/; max-age=0`;
  }
  dispatchEvent(new Event(LOOK_EVENT));
}

/**
 * Colours the browser's own bar (the phone's status bar, an installed app's
 * title bar) with the current background, so it matches the chosen look.
 */
export function syncBrowserBar(): void {
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  if (!bg) return;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", bg);
  }
}
