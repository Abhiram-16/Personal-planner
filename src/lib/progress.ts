/** A day is a summit day at 80% or more. */
export const SUMMIT_DAY = 0.8;

/** A short, calm line for how far the day has come. */
export function progressMessage(done: number, total: number): string {
  if (total === 0) return "Add a habit or task to start your climb.";
  const share = done / total;
  if (share === 1) return "Summit reached. Well climbed.";
  if (share >= SUMMIT_DAY) return "Summit day secured. Keep going.";
  if (share >= 0.5) return "Past halfway. Steady pace.";
  if (done > 0) return "On the trail.";
  return "Base camp. Pick one small step.";
}

/** Whole percent, never 100 until everything is done. */
export function percent(done: number, total: number): number {
  if (total === 0) return 0;
  if (done >= total) return 100;
  return Math.min(Math.round((done / total) * 100), 99);
}

/**
 * What to do next: the earliest open timed item that isn't past yet, else
 * the first open untimed one, else the earliest overdue timed one.
 * `now` is the local time as HH:MM.
 */
export function nextStep<T extends { done: boolean; time: string | null }>(
  items: T[],
  now: string,
): T | null {
  const open = items.filter((i) => !i.done);
  const timed = open.filter((i) => i.time !== null).sort((a, b) => a.time!.localeCompare(b.time!));
  return timed.find((i) => i.time! >= now) ?? open.find((i) => i.time === null) ?? timed[0] ?? null;
}
