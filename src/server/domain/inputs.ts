import { z } from "zod";
import { isDayString } from "@/lib/dates";

/** A local date, YYYY-MM-DD. */
export const dayString = z.string().refine(isDayString, "Expected a date as YYYY-MM-DD");

/** A row id. */
export const rowId = z.uuid();
