import { describe, expect, it } from "vitest";
import { lastUsedLabel, shortDate } from "@/lib/key-dates";

const tz = "Asia/Kolkata"; // UTC+5:30
const now = new Date("2026-12-27T12:00:00Z"); // 17:30 on 27 Dec in Kolkata

describe("shortDate", () => {
  it("gives the local date in the user's time zone", () => {
    expect(shortDate("2026-12-27T12:00:00Z", tz)).toBe("27 Dec 2026");
    // 20:00 UTC on the 27th is already the 28th in Kolkata
    expect(shortDate("2026-12-27T20:00:00Z", tz)).toBe("28 Dec 2026");
  });
});

describe("lastUsedLabel", () => {
  it.each([
    [null, "Never used"],
    ["2026-12-27T11:59:30Z", "Used just now"],
    ["2026-12-27T11:59:00Z", "Used 1 minute ago"],
    ["2026-12-27T11:15:00Z", "Used 45 minutes ago"],
    ["2026-12-27T10:00:00Z", "Used 2 hours ago"],
    // 00:30 on the 27th in Kolkata: earlier the same local day
    ["2026-12-26T19:00:00Z", "Used 17 hours ago"],
    // 23:30 on the 26th in Kolkata: the day before
    ["2026-12-26T18:00:00Z", "Used yesterday"],
    ["2026-12-20T12:00:00Z", "Used 7 days ago"],
    ["2026-11-01T12:00:00Z", "Used on 1 Nov 2026"],
  ])("describes %s as %s", (iso, label) => {
    expect(lastUsedLabel(iso, now, tz)).toBe(label);
  });
});
