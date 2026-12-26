/**
 * The colours an area can have. Each is designed to work as a tick, a dot and
 * a step on the trail in both themes, so areas pick from these only.
 */
export const AREA_COLORS = [
  "#ff6a3d",
  "#1f9e8f",
  "#7a5af5",
  "#e0a100",
  "#2f7fd8",
  "#e0457b",
  "#4c9a2a",
  "#8a6d55",
] as const;

export type AreaColor = (typeof AREA_COLORS)[number];

export const isAreaColor = (value: string): value is AreaColor =>
  (AREA_COLORS as readonly string[]).includes(value);

/** A name for each colour, for screen readers and tooltips. */
export const AREA_COLOR_NAMES: Record<AreaColor, string> = {
  "#ff6a3d": "Coral",
  "#1f9e8f": "Teal",
  "#7a5af5": "Violet",
  "#e0a100": "Amber",
  "#2f7fd8": "Blue",
  "#e0457b": "Rose",
  "#4c9a2a": "Green",
  "#8a6d55": "Clay",
};
