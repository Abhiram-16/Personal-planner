import { z } from "zod";
import { isDayString } from "@/lib/dates";

/** A local date, YYYY-MM-DD. */
export const dayString = z.string().refine(isDayString, "Expected a date as YYYY-MM-DD");

/** A row id. */
export const rowId = z.uuid();

/** A time of day, HH:MM (24-hour). */
export const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected a time as HH:MM");

/** A new order for a list: every id once, first to last. */
export const idOrder = z
  .array(rowId)
  .min(1)
  .max(200)
  .refine((ids) => new Set(ids).size === ids.length, "Each id once");
