import { describe, expect, it } from "vitest";
import { isValidTimeZone } from "@/lib/timezone";

describe("isValidTimeZone", () => {
  it.each(["UTC", "Asia/Kolkata", "America/New_York", "Europe/London"])("accepts %s", (tz) => {
    expect(isValidTimeZone(tz)).toBe(true);
  });

  it.each(["", "Mars/Olympus", "Asia/Kolkata; drop table", "x".repeat(65)])("rejects %j", (tz) => {
    expect(isValidTimeZone(tz)).toBe(false);
  });
});
