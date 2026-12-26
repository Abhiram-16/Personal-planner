"use server";

import { refresh } from "next/cache";
import type { z } from "zod";
import { requireContext } from "@/server/auth";
import {
  addArea,
  type addAreaInput,
  type archiveAreaInput,
  reorderAreas,
  type reorderInput,
  setAreaArchived,
  updateArea,
  type updateAreaInput,
} from "@/server/domain/areas";
import {
  addHabit,
  type addHabitInput,
  type archiveHabitInput,
  reorderHabits,
  setHabitArchived,
  updateHabit,
  type updateHabitInput,
} from "@/server/domain/habits";
import { saveAppearance, type saveAppearanceInput } from "@/server/domain/profile";

// Settings changes only what Today shows from now on, so nothing here touches
// a day's saved progress. Each action refreshes the page's data.

export async function addAreaAction(input: z.input<typeof addAreaInput>) {
  await addArea(await requireContext(), input);
  refresh();
}

export async function updateAreaAction(input: z.input<typeof updateAreaInput>) {
  await updateArea(await requireContext(), input);
  refresh();
}

export async function setAreaArchivedAction(input: z.input<typeof archiveAreaInput>) {
  await setAreaArchived(await requireContext(), input);
  refresh();
}

export async function reorderAreasAction(input: z.input<typeof reorderInput>) {
  await reorderAreas(await requireContext(), input);
  refresh();
}

export async function addHabitAction(input: z.input<typeof addHabitInput>) {
  await addHabit(await requireContext(), input);
  refresh();
}

export async function updateHabitAction(input: z.input<typeof updateHabitInput>) {
  await updateHabit(await requireContext(), input);
  refresh();
}

export async function setHabitArchivedAction(input: z.input<typeof archiveHabitInput>) {
  await setHabitArchived(await requireContext(), input);
  refresh();
}

export async function reorderHabitsAction(input: z.input<typeof reorderInput>) {
  await reorderHabits(await requireContext(), input);
  refresh();
}

/**
 * Saves part of the user's look. The browser has already applied it, so this
 * doesn't refresh the page.
 */
export async function saveAppearanceAction(input: z.input<typeof saveAppearanceInput>) {
  await saveAppearance(await requireContext(), input);
}
