import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/server/domain/fake-db";
import { mcpHandler } from "@/server/mcp/handler";

const userId = "00000000-0000-4000-8000-00000000000a";
const area = "10000000-0000-4000-8000-000000000001";
const habit = "20000000-0000-4000-8000-000000000001";
const task = "30000000-0000-4000-8000-000000000001";

const profile = {
  data: {
    display_name: "Abhiram Gadapa",
    timezone: "Asia/Kolkata",
    theme: "system",
    palette: "ember",
    background: "stone",
    text_size: "m",
    sky_glow: "normal",
    custom_color: null,
  },
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  // 09:00 on Sunday 27 Dec in Kolkata
  vi.setSystemTime(new Date("2026-12-27T03:30:00Z"));
});
afterEach(() => vi.useRealTimers());

let nextId = 1;

/** Sends one JSON-RPC message to the server and returns the reply's result or error. */
async function rpc(handler: (req: Request) => Promise<Response>, method: string, params = {}) {
  const response = await handler(
    new Request("https://summit.test/api/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "mcp-protocol-version": "2025-06-18",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: nextId++, method, params }),
    }),
  );
  const text = await response.text();
  const json = text.includes("data:")
    ? text
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5))
        .join("")
    : text;
  return JSON.parse(json) as { result?: Record<string, unknown>; error?: { message: string } };
}

async function callTool(handler: (req: Request) => Promise<Response>, name: string, args = {}) {
  const reply = await rpc(handler, "tools/call", { name, arguments: args });
  const result = reply.result as { content: { text: string }[]; isError?: boolean };
  return { isError: result.isError ?? false, data: JSON.parse(result.content[0]!.text) as unknown };
}

describe("Summit MCP server", () => {
  it("lists three read-only tools", async () => {
    const handler = mcpHandler({ userId, db: fakeDb({}).db });
    const reply = await rpc(handler, "tools/list");
    const tools = (reply.result?.tools ?? []) as {
      name: string;
      annotations: Record<string, unknown>;
    }[];
    expect(tools.map((t) => t.name).sort()).toEqual(["get_day", "get_week", "search"]);
    for (const tool of tools) {
      expect(tool.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false });
    }
  });

  it("get_day reads today in the user's time zone with everything on it", async () => {
    const { db, byTable } = fakeDb(
      {},
      {
        profiles: profile,
        areas: { data: [{ id: area, name: "Body", color: "#ff6a3d" }] },
        habits: {
          data: [
            {
              id: habit,
              area_id: area,
              title: "Stretch",
              time_of_day: "07:00:00",
              day_type_ids: null,
            },
          ],
        },
        habit_checks: { data: [{ habit_id: habit }] },
        tasks: {
          data: [
            {
              id: task,
              area_id: area,
              title: "Book physio",
              time: null,
              done_at: null,
              date: "2026-12-20",
            },
          ],
        },
        days: { data: { day_type_id: null, win: "Walked 8k", note: "" } },
        day_types: { data: [] },
        trackers: { data: [] },
        tracker_logs: { data: [] },
      },
    );

    const { isError, data } = await callTool(mcpHandler({ userId, db }), "get_day");

    expect(isError).toBe(false);
    expect(data).toMatchObject({
      date: "2026-12-27",
      weekday: "Sunday",
      isToday: true,
      dayType: null,
      progress: { done: 1, total: 2, percent: 50, summitDay: false },
      areas: [
        {
          name: "Body",
          items: [
            { id: habit, kind: "habit", title: "Stretch", time: "07:00", done: true },
            { id: task, kind: "task", title: "Book physio", time: null, done: false },
          ],
        },
      ],
      journal: { win: "Walked 8k", note: null },
    });
    // Every read is the key owner's own.
    expect(byTable.habits).toContainEqual(["eq", "user_id", userId]);
    expect(byTable.habit_checks).toContainEqual(["eq", "date", "2026-12-27"]);
  });

  it("get_day reads another day when asked", async () => {
    const { db, byTable } = fakeDb({ data: [] }, { profiles: profile, days: { data: null } });
    const { data } = await callTool(mcpHandler({ userId, db }), "get_day", { date: "2026-12-25" });
    expect(data).toMatchObject({ date: "2026-12-25", weekday: "Friday", isToday: false });
    expect(byTable.habit_checks).toContainEqual(["eq", "date", "2026-12-25"]);
  });

  it("get_week gives each day of the week and the streak as of today", async () => {
    const { db, byTable } = fakeDb(
      {},
      {
        profiles: profile,
        days: {
          data: [
            { date: "2026-12-25", done_count: 5, total_count: 5 },
            { date: "2026-12-26", done_count: 4, total_count: 5 },
            { date: "2026-12-27", done_count: 1, total_count: 5 },
          ],
        },
      },
    );

    const { data } = (await callTool(mcpHandler({ userId, db }), "get_week")) as {
      data: { days: { date: string; summitDay: boolean; saved: boolean }[] };
    };

    expect(data).toMatchObject({
      weekStart: "2026-12-21",
      weekEnd: "2026-12-27",
      summitDays: 2,
      currentStreak: 2,
    });
    expect(data.days.map((d) => [d.date, d.saved, d.summitDay])).toEqual([
      ["2026-12-21", false, false],
      ["2026-12-22", false, false],
      ["2026-12-23", false, false],
      ["2026-12-24", false, false],
      ["2026-12-25", true, true],
      ["2026-12-26", true, true],
      ["2026-12-27", true, false],
    ]);
    // The read reaches back far enough to count a long streak.
    expect(byTable.days).toContainEqual(["gte", "date", "2026-08-29"]);
  });

  it("search finds habits, tasks and journal entries", async () => {
    const { db } = fakeDb(
      {},
      {
        habits: { data: [{ id: habit, title: "Read pages", archived_at: null }] },
        tasks: { data: [] },
        days: { data: [] },
      },
    );
    const { data } = await callTool(mcpHandler({ userId, db }), "search", { query: "pages" });
    expect(data).toEqual({
      habits: [{ id: habit, title: "Read pages", archived: false }],
      tasks: [],
      journal: [],
    });
  });

  it("refuses bad input instead of guessing", async () => {
    const handler = mcpHandler({ userId, db: fakeDb({}).db });
    const reply = await rpc(handler, "tools/call", {
      name: "get_day",
      arguments: { date: "next tuesday" },
    });
    const failed =
      reply.error !== undefined || (reply.result as { isError?: boolean } | undefined)?.isError;
    expect(failed).toBe(true);
  });
});
