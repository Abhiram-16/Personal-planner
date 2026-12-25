"use server";

import { refresh } from "next/cache";
import type { z } from "zod";
import { requireContext } from "@/server/auth";
import type { Ctx } from "@/server/domain/context";
import type { DayItem } from "@/server/domain/day";
import { setDayType, type setDayTypeInput } from "@/server/domain/days";
import {
  type habitIdInput,
  removeHabit,
  restoreHabit,
  toggleHabit,
  type toggleHabitInput,
} from "@/server/domain/habits";
import { saveDayProgress } from "@/server/domain/progress";
import {
  addReminder,
  type addReminderInput,
  addTask,
  type addTaskInput,
  removeTask,
  restoreTask,
  type taskIdInput,
  toggleTask,
  type toggleTaskInput,
} from "@/server/domain/tasks";
import {
  addTracker,
  type addTrackerInput,
  removeTracker,
  restoreTracker,
  setTrackerValue,
  type setTrackerValueInput,
  type trackerIdInput,
} from "@/server/domain/trackers";

// Server actions for the Today page. Each one is a public endpoint: it checks
// the session, lets the domain function validate the input, saves the day's
// progress for the week strip and streak, then refreshes the page so the
// server's view replaces the optimistic one. `day` is the day on screen.

/** The change itself has saved; a failed progress count is logged, not thrown. */
async function afterChange(ctx: Ctx, day: string) {
  try {
    await saveDayProgress(ctx, { date: day });
  } catch (error) {
    console.error(error);
  }
  refresh();
}

export async function toggleHabitAction(input: z.input<typeof toggleHabitInput>): Promise<void> {
  const ctx = await requireContext();
  await toggleHabit(ctx, input);
  await afterChange(ctx, input.date);
}

export async function removeHabitAction(
  day: string,
  input: z.input<typeof habitIdInput>,
): Promise<void> {
  const ctx = await requireContext();
  await removeHabit(ctx, input);
  await afterChange(ctx, day);
}

export async function restoreHabitAction(
  day: string,
  input: z.input<typeof habitIdInput>,
): Promise<void> {
  const ctx = await requireContext();
  await restoreHabit(ctx, input);
  await afterChange(ctx, day);
}

export async function addTaskAction(input: z.input<typeof addTaskInput>): Promise<DayItem> {
  const ctx = await requireContext();
  const task = await addTask(ctx, input);
  await afterChange(ctx, input.date);
  return task;
}

export async function toggleTaskAction(
  day: string,
  input: z.input<typeof toggleTaskInput>,
): Promise<void> {
  const ctx = await requireContext();
  await toggleTask(ctx, input);
  await afterChange(ctx, day);
}

export async function removeTaskAction(
  day: string,
  input: z.input<typeof taskIdInput>,
): Promise<void> {
  const ctx = await requireContext();
  await removeTask(ctx, input);
  await afterChange(ctx, day);
}

export async function restoreTaskAction(
  day: string,
  input: z.input<typeof taskIdInput>,
): Promise<void> {
  const ctx = await requireContext();
  await restoreTask(ctx, input);
  await afterChange(ctx, day);
}

export async function setDayTypeAction(input: z.input<typeof setDayTypeInput>): Promise<void> {
  const ctx = await requireContext();
  await setDayType(ctx, input);
  // A new day type changes which habits apply, so the counts change too.
  await afterChange(ctx, input.date);
}

// Reminders and trackers have their own cards and don't count as steps, so
// these only refresh the page. Ticking or removing a reminder uses the task
// actions above.

export async function addReminderAction(input: z.input<typeof addReminderInput>): Promise<void> {
  await addReminder(await requireContext(), input);
  refresh();
}

export async function addTrackerAction(input: z.input<typeof addTrackerInput>): Promise<void> {
  await addTracker(await requireContext(), input);
  refresh();
}

export async function setTrackerValueAction(
  input: z.input<typeof setTrackerValueInput>,
): Promise<void> {
  await setTrackerValue(await requireContext(), input);
  refresh();
}

export async function removeTrackerAction(input: z.input<typeof trackerIdInput>): Promise<void> {
  await removeTracker(await requireContext(), input);
  refresh();
}

export async function restoreTrackerAction(input: z.input<typeof trackerIdInput>): Promise<void> {
  await restoreTracker(await requireContext(), input);
  refresh();
}
