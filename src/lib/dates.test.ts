import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  formatDay,
  formatDayWith,
  formatTime,
  isDayString,
  isTimeZone,
  localDate,
  weekOf,
  weekStart,
} from "@/lib/dates";

describe("localDate", () => {
  // 2026-12-15 20:30 UTC
  const instant = new Date(Date.UTC(2026, 11, 15, 20, 30));

  it("uses the user's time zone, not UTC", () => {
    expect(localDate("UTC", instant)).toBe("2026-12-15");
    expect(localDate("Asia/Kolkata", instant)).toBe("2026-12-16");
    expect(localDate("America/New_York", instant)).toBe("2026-12-15");
  });

  it("rolls over at local midnight", () => {
    const beforeMidnight = new Date(Date.UTC(2026, 11, 15, 18, 29)); // 23:59 in Kolkata
    const afterMidnight = new Date(Date.UTC(2026, 11, 15, 18, 30)); // 00:00 in Kolkata
    expect(localDate("Asia/Kolkata", beforeMidnight)).toBe("2026-12-15");
    expect(localDate("Asia/Kolkata", afterMidnight)).toBe("2026-12-16");
  });
});

describe("isDayString", () => {
  it.each(["2026-12-15", "2028-02-29", "2026-01-01"])("accepts %s", (value) => {
    expect(isDayString(value)).toBe(true);
  });

  it.each([
    "2026-02-30",
    "2027-02-29",
    "2026-13-01",
    "2026-12-5",
    "15-12-2026",
    "",
    "2026-12-15T00",
  ])("rejects %j", (value) => {
    expect(isDayString(value)).toBe(false);
  });
});

describe("formatDay", () => {
  it("names the day the string means, in any time zone", () => {
    expect(formatDay("2026-12-18", "en-GB")).toBe("Friday 18 December");
    expect(formatDay("2026-01-01", "en-GB")).toBe("Thursday 1 January");
  });
});

describe("formatTime", () => {
  it.each([
    ["00:05", "12:05 am"],
    ["07:30", "7:30 am"],
    ["12:00", "12:00 pm"],
    ["17:45", "5:45 pm"],
  ])("%s", (time, text) => {
    expect(formatTime(time)).toBe(text);
  });
});

describe("addDays", () => {
  it("steps across months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-28", 7)).toBe("2026-04-04");
    expect(addDays("2026-12-19", 0)).toBe("2026-12-19");
  });
});

describe("weekStart and weekOf", () => {
  it("weeks run Monday to Sunday", () => {
    expect(weekStart("2026-12-19")).toBe("2026-12-14"); // Saturday
    expect(weekStart("2026-12-14")).toBe("2026-12-14"); // Monday
    expect(weekStart("2026-12-20")).toBe("2026-12-14"); // Sunday
  });

  it("lists the seven days, across a new year", () => {
    expect(weekOf("2027-01-01")).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
  });
});

describe("formatDayWith", () => {
  it("formats the date itself, whatever the options", () => {
    expect(formatDayWith("2026-12-19", { weekday: "short" }, "en-GB")).toBe("Sat");
    expect(formatDayWith("2026-12-01", { month: "long", year: "numeric" }, "en-GB")).toBe(
      "December 2026",
    );
  });
});

describe("daysBetween", () => {
  it("counts whole days either way, across months and leap days", () => {
    expect(daysBetween("2026-12-19", "2026-12-19")).toBe(0);
    expect(daysBetween("2026-11-01", "2026-12-19")).toBe(48);
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
    expect(daysBetween("2026-12-19", "2026-12-18")).toBe(-1);
  });
});

describe("isTimeZone", () => {
  it("knows real zones and refuses made-up ones", () => {
    expect(isTimeZone("Asia/Kolkata")).toBe(true);
    expect(isTimeZone("America/New_York")).toBe(true);
    expect(isTimeZone("Mars/Base")).toBe(false);
  });
});
