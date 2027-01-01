import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { addDays, formatDayWith, localDate, weekOf } from "@/lib/dates";
import { percent } from "@/lib/progress";
import { type DayProgress, isSummitDay, summitStreak } from "@/lib/streak";
import type { Ctx } from "@/server/domain/context";
import { type DayView, getDay } from "@/server/domain/day";
import { getJournal, type Journal } from "@/server/domain/journal";
import { getProfile } from "@/server/domain/profile";
import { getProgress } from "@/server/domain/progress";
import { search } from "@/server/domain/search";
import { getReminders, type Reminder } from "@/server/domain/tasks";
import { getTrackers, type Tracker } from "@/server/domain/trackers";

// Read-only tools for Claude. Each one calls the domain layer with the key
// owner's context, so it sees exactly what the app shows and nothing more.

const weekday = (day: string) => formatDayWith(day, { weekday: "long" }, "en-GB");

function progressOf(done: number, total: number) {
  const day = { date: "", done, total };
  return { done, total, percent: percent(done, total), summitDay: isSummitDay(day) };
}

/** One day as Claude reads it. */
export function dayReport(
  today: string,
  day: DayView,
  extra: { reminders: Reminder[]; trackers: Tracker[]; journal: Journal },
) {
  const items = [...day.areas.flatMap((a) => a.items), ...day.otherTasks];
  const item = ({ id, kind, title, time, done }: DayView["otherTasks"][number]) => ({
    id,
    kind,
    title,
    time,
    done,
  });
  return {
    date: day.date,
    weekday: weekday(day.date),
    isToday: day.date === today,
    dayType: day.dayType?.name ?? null,
    progress: progressOf(items.filter((i) => i.done).length, items.length),
    areas: day.areas.map((a) => ({ name: a.name, items: a.items.map(item) })),
    otherTasks: day.otherTasks.map(item),
    reminders: extra.reminders.map(({ id, title, since, done }) => ({ id, title, since, done })),
    trackers: extra.trackers.map(({ id, name, kind, unit, dayNumber, value }) => ({
      id,
      name,
      kind,
      unit,
      dayNumber,
      value,
    })),
    journal: { win: extra.journal.win || null, note: extra.journal.note || null },
  };
}

/** The Monday-to-Sunday week around `date`, with the streak as of today. */
export function weekReport(date: string, today: string, saved: DayProgress[]) {
  const byDate = new Map(saved.map((d) => [d.date, d]));
  const days = weekOf(date).map((day) => {
    const p = byDate.get(day) ?? { done: 0, total: 0 };
    return {
      date: day,
      weekday: weekday(day),
      saved: byDate.has(day),
      ...progressOf(p.done, p.total),
    };
  });
  return {
    weekStart: days[0]!.date,
    weekEnd: days[6]!.date,
    days,
    summitDays: days.filter((d) => d.summitDay).length,
    currentStreak: summitStreak(saved, today),
  };
}

/** A date argument: the user's today when left out. */
const dateArg = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .describe("A date as YYYY-MM-DD. Leave it out for today in the user's time zone.");

const readOnly = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };

const asResult = (data: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data) }],
});

/** How far back the streak looks: longer streaks still count, but cap the read. */
const STREAK_DAYS = 120;

/** Adds Summit's read-only tools to an MCP server, acting as `ctx`'s user. */
export function registerReadTools(server: McpServer, ctx: Ctx) {
  const today = async () => localDate((await getProfile(ctx)).timezone);
  const timeZone = async () => (await getProfile(ctx)).timezone;

  server.registerTool(
    "get_day",
    {
      title: "Get a day",
      description:
        "The user's Summit planner for one day: day type, progress (a summit day is 80% done or more), habits and tasks grouped by area with times and whether each is done, carry-over reminders, trackers, and the day's win and notes from the journal.",
      inputSchema: z.object({ date: dateArg }),
      annotations: { title: "Get a day", ...readOnly },
    },
    async ({ date }) => {
      const tz = await timeZone();
      const now = localDate(tz);
      const day = date ?? now;
      const [view, reminders, trackers, journal] = await Promise.all([
        getDay(ctx, { date: day }),
        getReminders(ctx, { date: day, timeZone: tz }),
        getTrackers(ctx, { date: day }),
        getJournal(ctx, { date: day }),
      ]);
      return asResult(dayReport(now, view, { reminders, trackers, journal }));
    },
  );

  server.registerTool(
    "get_week",
    {
      title: "Get a week",
      description:
        "Progress for each day of the Monday-to-Sunday week that contains a date: done and total steps, percent, and whether it was a summit day (80% or more). Also the number of summit days that week and the current summit streak as of today. Days the user never opened have saved: false.",
      inputSchema: z.object({ date: dateArg }),
      annotations: { title: "Get a week", ...readOnly },
    },
    async ({ date }) => {
      const now = await today();
      const week = weekOf(date ?? now);
      const from = [week[0]!, addDays(now, -STREAK_DAYS)].sort()[0]!;
      const to = [week[6]!, now].sort()[1]!;
      const saved = await getProgress(ctx, { from, to });
      return asResult(weekReport(date ?? now, now, saved));
    },
  );

  server.registerTool(
    "search",
    {
      title: "Search the planner",
      description:
        "Finds the user's habits, tasks (including reminders and inbox tasks), and journal wins and notes that contain some text, case ignored. Up to 20 of each.",
      inputSchema: z.object({
        query: z.string().min(2).max(100).describe("Text to look for, at least 2 characters."),
      }),
      annotations: { title: "Search the planner", ...readOnly },
    },
    async ({ query }) => asResult(await search(ctx, { query })),
  );
}
