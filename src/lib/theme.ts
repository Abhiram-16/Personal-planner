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

const surfaces = (
  page: string,
  bg: string,
  bgGlow: string,
  card: string,
  card2: string,
  ink: string,
  mute: string,
  line: string,
): Surfaces => ({ page, bg, bgGlow, card, card2, ink, mute, line });

const brand = (
  primary: string,
  onPrimary: string,
  rail: string,
  railInk: string,
  soft: string,
  softInk: string,
): Brand => ({ primary, onPrimary, rail, railInk, soft, softInk });

/** The surfaces a user can pick in Settings > Appearance. Stone is the default. */
export const BACKGROUNDS = {
  stone: {
    light: surfaces(
      "#e7dfd6",
      "#f7f3ee",
      "#fbf8f4",
      "#fffdfa",
      "#f3ece5",
      "#1d1a17",
      "#5f5850",
      "#e8ded4",
    ),
    dark: surfaces(
      "#0c0a09",
      "#141110",
      "#1c1816",
      "#211d1a",
      "#2a2521",
      "#f1ebe5",
      "#aaa096",
      "#322b26",
    ),
  },
  paper: {
    light: surfaces(
      "#e6e5e2",
      "#f6f5f3",
      "#fafaf8",
      "#ffffff",
      "#f0efec",
      "#1b1b1a",
      "#5b5a57",
      "#e5e3df",
    ),
    dark: surfaces(
      "#0b0b0b",
      "#131313",
      "#1a1a1a",
      "#1e1e1e",
      "#272727",
      "#eeeeec",
      "#a6a5a1",
      "#2f2f2e",
    ),
  },
  mist: {
    light: surfaces(
      "#dfe4e8",
      "#f1f4f6",
      "#f7f9fa",
      "#fcfdfe",
      "#e9eef2",
      "#17202a",
      "#52606d",
      "#dde4ea",
    ),
    dark: surfaces(
      "#090c10",
      "#10151b",
      "#161d24",
      "#19212a",
      "#212b35",
      "#e9eef3",
      "#9daab7",
      "#2a3440",
    ),
  },
  sage: {
    light: surfaces(
      "#dfe4dc",
      "#f2f5f0",
      "#f8faf6",
      "#fdfefc",
      "#eaf0e6",
      "#1a2119",
      "#556052",
      "#dfe6da",
    ),
    dark: surfaces(
      "#0a0d09",
      "#121610",
      "#181e16",
      "#1c231a",
      "#242c21",
      "#e9eee6",
      "#a2ad9d",
      "#2c3629",
    ),
  },
  dune: {
    light: surfaces(
      "#ebe1cf",
      "#f8f2e7",
      "#fbf7ef",
      "#fffcf5",
      "#f3ead9",
      "#221c12",
      "#62563f",
      "#ebdfca",
    ),
    dark: surfaces(
      "#0d0b07",
      "#16130d",
      "#1d1912",
      "#221d15",
      "#2b251b",
      "#f2ebdd",
      "#aea38c",
      "#352d21",
    ),
  },
} satisfies Record<string, Record<Mode, Surfaces>>;

/** The brand colours a user can pick. Ember is the default. */
export const PALETTES = {
  ember: {
    light: brand("#b8502a", "#ffffff", "#c4603a", "#ffffff", "#f6e5dc", "#8f3d1d"),
    dark: brand("#e8875c", "#1d1a17", "#a9492a", "#ffffff", "#3a2219", "#f2a27f"),
  },
  juniper: {
    light: brand("#2f6b4a", "#ffffff", "#3a7a57", "#ffffff", "#e2efe6", "#24563b"),
    dark: brand("#7cc49a", "#13201a", "#2f6b4a", "#ffffff", "#1b2d23", "#9fd6b5"),
  },
  lake: {
    light: brand("#2c5f9e", "#ffffff", "#3a6fae", "#ffffff", "#e1eaf6", "#24518a"),
    dark: brand("#86b2e8", "#111a26", "#2c5585", "#ffffff", "#18263a", "#a9c8ef"),
  },
  plum: {
    light: brand("#6a3f8f", "#ffffff", "#7a4d9e", "#ffffff", "#eee5f4", "#5a2f7d"),
    dark: brand("#c4a0e6", "#1e1426", "#5e3a7e", "#ffffff", "#2a1f35", "#d5b9ef"),
  },
  graphite: {
    light: brand("#2a2724", "#ffffff", "#3a3632", "#ffffff", "#ebe6e0", "#3a3632"),
    dark: brand("#e6e0d9", "#1d1a17", "#3a3632", "#ffffff", "#2e2a27", "#e0d9d1"),
  },
} satisfies Record<string, Record<Mode, Brand>>;

export type BackgroundName = keyof typeof BACKGROUNDS;
export type PaletteName = keyof typeof PALETTES;

/** Names shown in Settings. Ours, not any template's. */
export const BACKGROUND_LABELS: Record<BackgroundName, string> = {
  stone: "Stone",
  paper: "Paper",
  mist: "Mist",
  sage: "Sage",
  dune: "Dune",
};

export const PALETTE_LABELS: Record<PaletteName, string> = {
  ember: "Ember",
  juniper: "Juniper",
  lake: "Lake",
  plum: "Plum",
  graphite: "Graphite",
};

export const DEFAULT_BACKGROUND: BackgroundName = "stone";
export const DEFAULT_PALETTE: PaletteName = "ember";

/** The mountain keeps its cool blues in every theme. */
const SCENE: Record<Mode, Record<string, string>> = {
  light: { far: "#c8d2da", mid: "#93a6b6", peak: "#4a6378", snow: "#ffffff", sun: "#ffd27a" },
  dark: { far: "#28323c", mid: "#33465a", peak: "#3d5368", snow: "#d6dde3", sun: "#f2e6c4" },
};

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
export const vars = (values: Record<string, string>) =>
  Object.entries(values)
    .map(([key, value]) => `--${kebab(key)}:${value};`)
    .join("");

/**
 * The CSS for every theme. Defaults sit on :root; data-theme="dark" swaps to
 * dark; data-background and data-palette pick the others. A custom palette's
 * colours are added in the browser (see appearance.ts).
 */
export function themeCss(): string {
  const rules: string[] = [];
  const base = (mode: Mode) =>
    vars({
      ...BACKGROUNDS[DEFAULT_BACKGROUND][mode],
      ...PALETTES[DEFAULT_PALETTE][mode],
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
