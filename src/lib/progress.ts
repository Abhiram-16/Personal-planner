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
 * Open items in the order to do them: timed ones still ahead (earliest
 * first), then untimed ones, then timed ones already past (earliest first).
 * `now` is the local time as HH:MM.
 */
export function upNext<T extends { done: boolean; time: string | null }>(
  items: T[],
  now: string,
): T[] {
  const open = items.filter((i) => !i.done);
  const timed = open.filter((i) => i.time !== null).sort((a, b) => a.time!.localeCompare(b.time!));
  return [
    ...timed.filter((i) => i.time! >= now),
    ...open.filter((i) => i.time === null),
    ...timed.filter((i) => i.time! < now),
  ];
}

/** What to do next: the first item of upNext, or null when everything is done. */
export function nextStep<T extends { done: boolean; time: string | null }>(
  items: T[],
  now: string,
): T | null {
  return upNext(items, now)[0] ?? null;
}

/** The line under the greeting: what is left, then how the climb is going. */
export function daySummary(items: { done: boolean; time: string | null }[]): string {
  const open = items.filter((i) => !i.done);
  const done = items.length - open.length;
  if (items.length === 0 || open.length === 0) return progressMessage(done, items.length);
  const timed = open.filter((i) => i.time !== null).length;
  const left = `${open.length} ${open.length === 1 ? "step" : "steps"} left`;
  return `${left}${timed ? `, ${timed} at a set time` : ""}. ${progressMessage(done, items.length)}`;
}

/** The items with a set time, earliest first (done ones too: it's the day's plan). */
export function schedule<T extends { time: string | null }>(items: T[]): (T & { time: string })[] {
  return items
    .filter((i): i is T & { time: string } => i.time !== null)
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** Where the "Now" line sits in a schedule: before the first item not yet past. */
export function nowIndex(slots: { time: string }[], now: string): number {
  const index = slots.findIndex((s) => s.time >= now);
  return index === -1 ? slots.length : index;
}
