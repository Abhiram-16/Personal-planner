"use server";

import type { z } from "zod";
import { requireContext } from "@/server/auth";
import { saveJournal, type saveJournalInput } from "@/server/domain/journal";

// The editor keeps its own text, so a save doesn't refresh the page (that
// could fight with typing). Moving to another day loads it fresh.
export async function saveJournalAction(input: z.input<typeof saveJournalInput>): Promise<void> {
  await saveJournal(await requireContext(), input);
}
