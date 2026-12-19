import { describe, expect, it } from "vitest";
import { formatDay, isDayString, localDate, formatTime } from "@/lib/dates";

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
