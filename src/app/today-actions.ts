"use server";

import { refresh } from "next/cache";
import type { z } from "zod";
import { requireContext } from "@/server/auth";
import type { DayItem } from "@/server/domain/day";
import { toggleHabit, type toggleHabitInput } from "@/server/domain/habits";
import {
  addTask,
  type addTaskInput,
  removeTask,
  restoreTask,
  type taskIdInput,
  toggleTask,
  type toggleTaskInput,
} from "@/server/domain/tasks";

// Server actions for the Today page. Each one is a public endpoint: it checks
// the session, lets the domain function validate the input, then refreshes
// the page so the server's view replaces the optimistic one.

export async function toggleHabitAction(input: z.input<typeof toggleHabitInput>): Promise<void> {
  await toggleHabit(await requireContext(), input);
  refresh();
}

export async function addTaskAction(input: z.input<typeof addTaskInput>): Promise<DayItem> {
  const task = await addTask(await requireContext(), input);
  refresh();
  return task;
}

export async function toggleTaskAction(input: z.input<typeof toggleTaskInput>): Promise<void> {
  await toggleTask(await requireContext(), input);
  refresh();
}

export async function removeTaskAction(input: z.input<typeof taskIdInput>): Promise<void> {
  await removeTask(await requireContext(), input);
  refresh();
}

export async function restoreTaskAction(input: z.input<typeof taskIdInput>): Promise<void> {
  await restoreTask(await requireContext(), input);
  refresh();
}
