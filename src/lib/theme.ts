/**
 * Summit's themes. Every colour the app chrome uses comes from here and is
 * written out as CSS variables on <html>, so switching theme, palette or
 * background is a swap of variables, never a component change.
 *
 * - theme: light or dark (System resolves to one of them in the browser)
 * - background: the surfaces (page, frame, cards, text, lines)
 * - palette: the brand (primary buttons, rail, soft tints)
 *
 * The mountain scene, the coral climb and the area colours are not themed.
 * Every combination is contrast-checked in theme.test.ts.
 */

export type Mode = "light" | "dark";

export type Surfaces = {
  page: string; // around the frame
  bg: string; // the frame
  bgGlow: string; // soft glow before the sky is known
  card: string;
  card2: string; // quiet fills inside cards
  ink: string;
  mute: string;
  line: string;
};

export type Brand = {
  primary: string;
  onPrimary: string;
  rail: string;
  railInk: string;
  soft: string;
  softInk: string;
};

export const BACKGROUNDS: Record<string, Record<Mode, Surfaces>> = {
  stone: {
    light: {
      page: "#e7dfd6",
      bg: "#f7f3ee",
      bgGlow: "#fbf8f4",
      card: "#fffdfa",
      card2: "#f3ece5",
      ink: "#1d1a17",
      mute: "#5f5850",
      line: "#e8ded4",
    },
    dark: {
      page: "#0c0a09",
      bg: "#141110",
      bgGlow: "#1c1816",
      card: "#211d1a",
      card2: "#2a2521",
      ink: "#f1ebe5",
      mute: "#aaa096",
      line: "#322b26",
    },
  },
};

export const PALETTES: Record<string, Record<Mode, Brand>> = {
  ember: {
    light: {
      primary: "#b8502a",
      onPrimary: "#ffffff",
      rail: "#c4603a",
      railInk: "#ffffff",
      soft: "#f6e5dc",
      softInk: "#8f3d1d",
    },
    dark: {
      primary: "#e8875c",
      onPrimary: "#1d1a17",
      rail: "#a9492a",
      railInk: "#ffffff",
      soft: "#3a2219",
      softInk: "#f2a27f",
    },
  },
};

export const DEFAULT_BACKGROUND = "stone";
export const DEFAULT_PALETTE = "ember";

/** The mountain keeps its cool blues in every theme. */
const SCENE: Record<Mode, Record<string, string>> = {
  light: { far: "#c8d2da", mid: "#93a6b6", peak: "#4a6378", snow: "#ffffff", sun: "#ffd27a" },
  dark: { far: "#28323c", mid: "#33465a", peak: "#3d5368", snow: "#d6dde3", sun: "#f2e6c4" },
};

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const vars = (values: Record<string, string>) =>
  Object.entries(values)
    .map(([key, value]) => `--${kebab(key)}:${value};`)
    .join("");

/**
 * The CSS for every theme. Defaults sit on :root; data-theme="dark" swaps to
 * dark; data-background and data-palette pick the others (Day 9b).
 */
export function themeCss(): string {
  const rules: string[] = [];
  const base = (mode: Mode) =>
    vars({
      ...BACKGROUNDS[DEFAULT_BACKGROUND]![mode],
      ...PALETTES[DEFAULT_PALETTE]![mode],
      ...SCENE[mode],
    });
  rules.push(`:root{color-scheme:light;${base("light")}}`);
  rules.push(`:root[data-theme="dark"]{color-scheme:dark;${base("dark")}}`);
  for (const [name, modes] of Object.entries(BACKGROUNDS)) {
    rules.push(`:root[data-background="${name}"]{${vars(modes.light)}}`);
    rules.push(`:root[data-theme="dark"][data-background="${name}"]{${vars(modes.dark)}}`);
  }
  for (const [name, modes] of Object.entries(PALETTES)) {
    rules.push(`:root[data-palette="${name}"]{${vars(modes.light)}}`);
    rules.push(`:root[data-theme="dark"][data-palette="${name}"]{${vars(modes.dark)}}`);
  }
  return rules.join("\n");
}
