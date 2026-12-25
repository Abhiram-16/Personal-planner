import { addDays } from "@/lib/dates";
import { SUMMIT_DAY } from "@/lib/progress";

/** How much of one day was done, as saved in the days table. */
export type DayProgress = { date: string; done: number; total: number };

/** A summit day has something planned and 80% or more of it done. */
export function isSummitDay(day: DayProgress | undefined): boolean {
  return !!day && day.total > 0 && day.done / day.total >= SUMMIT_DAY;
}

/**
 * How many summit days in a row lead up to `today`. Today counts once it is
 * a summit day; until then the streak still stands on yesterday, because the
 * day isn't over. A day with nothing saved breaks the streak.
 */
export function summitStreak(days: DayProgress[], today: string): number {
  const byDate = new Map(days.map((d) => [d.date, d]));
  let day = isSummitDay(byDate.get(today)) ? today : addDays(today, -1);
  let count = 0;
  while (isSummitDay(byDate.get(day))) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

/** `days` with one day's progress set to `day` (the live count on screen). */
export function withDay(days: DayProgress[], day: DayProgress): DayProgress[] {
  return [...days.filter((d) => d.date !== day.date), day];
}

/** The link for a day on a page (Today by default): today is the plain page. */
export function dayHref(day: string, today: string, page = "/"): string {
  return day === today ? page : `${page}?date=${day}`;
}
