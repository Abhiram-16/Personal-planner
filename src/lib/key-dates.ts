import { daysBetween, formatDayWith, localDate } from "@/lib/dates";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "27 Dec 2026": the local date of an instant, in the user's time zone. */
export function shortDate(iso: string, timeZone: string): string {
  return formatDayWith(
    localDate(timeZone, new Date(iso)),
    { day: "numeric", month: "short", year: "numeric" },
    "en-GB",
  );
}

/** When a key was last used, in words: "Used 3 hours ago", "Never used". */
export function lastUsedLabel(iso: string | null, now: Date, timeZone: string): string {
  if (!iso) return "Never used";
  const used = new Date(iso);
  const minutes = Math.floor((now.getTime() - used.getTime()) / 60_000);
  if (minutes < 1) return "Used just now";
  if (minutes < 60) return `Used ${plural(minutes, "minute")} ago`;

  const days = daysBetween(localDate(timeZone, used), localDate(timeZone, now));
  if (days <= 0) return `Used ${plural(Math.floor(minutes / 60), "hour")} ago`;
  if (days === 1) return "Used yesterday";
  if (days < 30) return `Used ${days} days ago`;
  return `Used on ${shortDate(iso, timeZone)}`;
}
