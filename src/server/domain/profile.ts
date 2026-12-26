import { z } from "zod";
import {
  type Appearance,
  BACKGROUND_NAMES,
  DEFAULT_APPEARANCE,
  GLOWS,
  PALETTE_NAMES,
  TEXT_SIZES,
} from "@/lib/appearance";
import { checkCustomColor } from "@/lib/custom-color";
import { firstName } from "@/lib/names";
import { isValidTimeZone } from "@/lib/timezone";
import type { Ctx } from "@/server/domain/context";

export type Profile = {
  displayName: string | null;
  firstName: string | null;
  timezone: string;
  appearance: Appearance;
};

const pick = <T extends string>(list: readonly T[], value: string, fallback: T): T =>
  (list as readonly string[]).includes(value) ? (value as T) : fallback;

/** A profile row's look, with anything unknown read as the default. */
export function toAppearance(row: {
  theme: string;
  palette: string;
  background: string;
  text_size: string;
  sky_glow: string;
  custom_color: string | null;
}): Appearance {
  const d = DEFAULT_APPEARANCE;
  return {
    theme: pick(["system", "light", "dark"], row.theme, d.theme),
    palette: pick([...PALETTE_NAMES, "custom"], row.palette, d.palette),
    background: pick(BACKGROUND_NAMES, row.background, d.background),
    textSize: pick(TEXT_SIZES, row.text_size, d.textSize),
    glow: pick(GLOWS, row.sky_glow, d.glow),
    customColor: row.custom_color,
  };
}

const PROFILE_COLUMNS =
  "display_name, timezone, theme, palette, background, text_size, sky_glow, custom_color";

/** The signed-in user's profile. */
export async function getProfile(ctx: Ctx): Promise<Profile> {
  const { data, error } = await ctx.db
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", ctx.userId)
    .single();
  if (error) throw new Error(`getProfile failed: ${error.message}`);
  return {
    displayName: data.display_name,
    firstName: firstName(data.display_name),
    timezone: data.timezone,
    appearance: toAppearance(data),
  };
}

export const setTimezoneInput = z.object({
  timezone: z.string().refine(isValidTimeZone, "Unknown time zone"),
});

/** Saves the user's IANA time zone, which defines what "today" means for them. */
export async function setTimezone(ctx: Ctx, input: unknown): Promise<void> {
  const { timezone } = setTimezoneInput.parse(input);
  const { error } = await ctx.db.from("profiles").update({ timezone }).eq("id", ctx.userId);
  if (error) throw new Error(`setTimezone failed: ${error.message}`);
}

export const saveAppearanceInput = z
  .object({
    theme: z.enum(["system", "light", "dark"]).optional(),
    palette: z.enum([...PALETTE_NAMES, "custom"]).optional(),
    background: z.enum(BACKGROUND_NAMES).optional(),
    textSize: z.enum(TEXT_SIZES).optional(),
    glow: z.enum(GLOWS).optional(),
    customColor: z
      .string()
      .transform((c) => c.toLowerCase())
      .refine((c) => checkCustomColor(c).ok, "That colour isn't readable enough")
      .optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Nothing to change")
  .refine(
    (v) => v.palette !== "custom" || v.customColor !== undefined,
    "A custom palette needs its colour",
  );

/**
 * Saves part of the user's look. A custom colour is saved only if it passes
 * the same contrast checks as Summit's own palettes.
 */
export async function saveAppearance(ctx: Ctx, input: unknown): Promise<void> {
  const { theme, palette, background, textSize, glow, customColor } =
    saveAppearanceInput.parse(input);
  const { error } = await ctx.db
    .from("profiles")
    .update({
      theme,
      palette,
      background,
      text_size: textSize,
      sky_glow: glow,
      custom_color: customColor,
    })
    .eq("id", ctx.userId);
  if (error) throw new Error(`saveAppearance failed: ${error.message}`);
}
