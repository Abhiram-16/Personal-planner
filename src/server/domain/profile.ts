import { z } from "zod";
import { firstName } from "@/lib/names";
import { isValidTimeZone } from "@/lib/timezone";
import type { Ctx } from "@/server/domain/context";

export type Profile = {
  displayName: string | null;
  firstName: string | null;
  timezone: string;
};

/** The signed-in user's profile. */
export async function getProfile(ctx: Ctx): Promise<Profile> {
  const { data, error } = await ctx.db
    .from("profiles")
    .select("display_name, timezone")
    .eq("id", ctx.userId)
    .single();
  if (error) throw new Error(`getProfile failed: ${error.message}`);
  return {
    displayName: data.display_name,
    firstName: firstName(data.display_name),
    timezone: data.timezone,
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
