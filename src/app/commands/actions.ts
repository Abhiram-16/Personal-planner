"use server";

import type { z } from "zod";
import { localDate } from "@/lib/dates";
import { getCurrentProfile, requireContext } from "@/server/auth";
import { type AreaOption, listAreas } from "@/server/domain/areas";
import { search, type searchInput, type SearchResults } from "@/server/domain/search";

/** Search for the top bar. Read-only, so it doesn't refresh the page. */
export async function searchAction(input: z.input<typeof searchInput>): Promise<SearchResults> {
  return search(await requireContext(), input);
}

/** What the New dialog needs: today's date in the user's time zone and their areas. */
export async function quickAddOptionsAction(): Promise<{ today: string; areas: AreaOption[] }> {
  const ctx = await requireContext();
  const profile = await getCurrentProfile();
  return { today: localDate(profile.timezone), areas: await listAreas(ctx) };
}
