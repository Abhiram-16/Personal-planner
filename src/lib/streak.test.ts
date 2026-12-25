import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { dayHref, isSummitDay, summitStreak, withDay } from "@/lib/streak";

const day = (date: string, done: number, total: number) => ({ date, done, total });

describe("isSummitDay", () => {
  it("needs 80% or more of a non-empty day", () => {
    expect(isSummitDay(day("2026-12-19", 4, 5))).toBe(true);
    expect(isSummitDay(day("2026-12-19", 12, 15))).toBe(true);
    expect(isSummitDay(day("2026-12-19", 7, 9))).toBe(false);
    expect(isSummitDay(day("2026-12-19", 0, 0))).toBe(false);
    expect(isSummitDay(undefined)).toBe(false);
  });
});

describe("summitStreak", () => {
  const today = "2026-12-19";

  it("counts summit days in a row up to today", () => {
    const days = [day("2026-12-17", 5, 5), day("2026-12-18", 4, 5), day("2026-12-19", 8, 10)];
    expect(summitStreak(days, today)).toBe(3);
  });

  it("keeps yesterday's streak while today is still in progress", () => {
    const days = [day("2026-12-17", 5, 5), day("2026-12-18", 4, 5), day("2026-12-19", 1, 10)];
    expect(summitStreak(days, today)).toBe(2);
    expect(summitStreak(days.slice(0, 2), today)).toBe(2);
  });

  it("stops at a missed day or a day with no record", () => {
    expect(summitStreak([day("2026-12-16", 5, 5), day("2026-12-18", 5, 5)], today)).toBe(1);
    expect(summitStreak([day("2026-12-17", 2, 5), day("2026-12-18", 5, 5)], today)).toBe(1);
  });

  it("is zero when yesterday and today aren't summit days", () => {
    expect(summitStreak([day("2026-12-17", 5, 5)], today)).toBe(0);
    expect(summitStreak([], today)).toBe(0);
  });

  it("ignores days after today and runs across a new year", () => {
    const days = [day("2026-12-31", 5, 5), day("2027-01-01", 5, 5), day("2027-01-02", 5, 5)];
    expect(summitStreak(days, "2027-01-01")).toBe(2);
  });

  it("handles long streaks", () => {
    const days = Array.from({ length: 400 }, (_, i) => ({
      date: addDays(today, -i),
      done: 1,
      total: 1,
    }));
    expect(summitStreak(days, today)).toBe(400);
  });
});

describe("withDay", () => {
  it("replaces that day's saved progress, or adds it", () => {
    const days = [day("2026-12-18", 1, 5), day("2026-12-19", 0, 5)];
    expect(withDay(days, day("2026-12-19", 5, 5))).toEqual([
      day("2026-12-18", 1, 5),
      day("2026-12-19", 5, 5),
    ]);
    expect(withDay([], day("2026-12-19", 1, 2))).toEqual([day("2026-12-19", 1, 2)]);
  });

  it("lets a live tick start a streak", () => {
    const saved = [day("2026-12-18", 5, 5), day("2026-12-19", 3, 5)];
    expect(summitStreak(withDay(saved, day("2026-12-19", 4, 5)), "2026-12-19")).toBe(2);
  });
});

describe("dayHref", () => {
  it("links today to the plain page and other days by date", () => {
    expect(dayHref("2026-12-19", "2026-12-19")).toBe("/");
    expect(dayHref("2026-12-18", "2026-12-19")).toBe("/?date=2026-12-18");
    expect(dayHref("2026-12-19", "2026-12-19", "/journal")).toBe("/journal");
    expect(dayHref("2026-12-18", "2026-12-19", "/journal")).toBe("/journal?date=2026-12-18");
  });
});
