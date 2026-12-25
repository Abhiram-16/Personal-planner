/**
 * A "day" in Summit is a local date string, YYYY-MM-DD, in the user's time
 * zone. Never derive one with toISOString(), which uses UTC and is wrong for
 * anyone east or west of Greenwich for part of every day.
 */

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The local date in `timeZone` at the instant `now`. */
export function localDate(timeZone: string, now: Date = new Date()): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** True for a real calendar date written as YYYY-MM-DD (rejects 2026-02-30). */
export function isDayString(value: string): boolean {
  const match = DAY.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/**
 * A day string as a readable date, such as "Friday, 18 December". It formats
 * the date itself (in UTC, where the string's midnight lives), so the result
 * never depends on the viewer's clock or time zone.
 */
export function formatDay(day: string, locale?: string): string {
  return formatDayWith(day, { weekday: "long", day: "numeric", month: "long" }, locale);
}

/** A clock time written HH:MM as "7:30 am" or "5:00 pm". */
export function formatTime(time: string): string {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "am" : "pm"}`;
}

const utc = (day: string) => new Date(`${day}T00:00:00Z`);
const pad = (n: number) => String(n).padStart(2, "0");
const toDay = (date: Date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

/** The day `n` days after `day` (before, when n is negative). */
export function addDays(day: string, n: number): string {
  const date = utc(day);
  date.setUTCDate(date.getUTCDate() + n);
  return toDay(date);
}

/** The Monday of the week that `day` falls in. */
export function weekStart(day: string): string {
  return addDays(day, -((utc(day).getUTCDay() + 6) % 7));
}

/** The seven days, Monday to Sunday, of the week that `day` falls in. */
export function weekOf(day: string): string[] {
  const monday = weekStart(day);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Formats a day string with any date options, independent of the viewer's clock. */
export function formatDayWith(
  day: string,
  options: Intl.DateTimeFormatOptions,
  locale?: string,
): string {
  return utc(day).toLocaleDateString(locale, { ...options, timeZone: "UTC" });
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to).getTime() - utc(from).getTime()) / 86_400_000);
}

/** True for a time zone this runtime knows, such as "Asia/Kolkata". */
export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
