export type DayPart = "morning" | "afternoon" | "evening";

/** Which part of the day a local hour (0 to 23) falls in. */
export function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}

/** "Good morning", or "Good morning, Abhiram" when a name is known. */
export function greeting(hour: number, name?: string): string {
  const base = `Good ${dayPart(hour)}`;
  const trimmed = name?.trim();
  return trimmed ? `${base}, ${trimmed}` : base;
}
