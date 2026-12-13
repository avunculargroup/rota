import { describe, expect, it } from "vitest";
import { formatDayMonth, formatTimeRange, hoursBetween, melbourneWeekStart, overlaps, weekdayName } from "@/domain/clock";

describe("clock helpers", () => {
  it("formats time ranges with an en dash, lower-case am/pm and no :00", () => {
    expect(formatTimeRange("2027-01-14T07:00:00+11:00", "2027-01-14T15:00:00+11:00")).toBe("7 am – 3 pm");
    expect(formatTimeRange("2027-01-14T11:30:00+11:00", "2027-01-15T00:00:00+11:00")).toBe("11:30 am – 12 am");
    expect(formatTimeRange("2027-01-14T12:00:00+11:00", "2027-01-14T23:00:00+11:00")).toBe("12 pm – 11 pm");
  });

  it("reads weekdays in Melbourne whatever the input offset", () => {
    expect(weekdayName("2027-01-14T07:00:00+11:00")).toBe("Thursday");
    // 10 pm Wednesday UTC is 9 am Thursday in Melbourne.
    expect(weekdayName("2027-01-13T22:00:00Z")).toBe("Thursday");
  });

  it("formats a date-only value as day and short month", () => {
    expect(formatDayMonth("2027-01-02")).toBe("2 Jan");
  });

  it("works out the Monday of the Melbourne week", () => {
    expect(melbourneWeekStart("2027-01-14T07:00:00+11:00")).toBe("2027-01-11");
    expect(melbourneWeekStart("2027-01-17T23:00:00+11:00")).toBe("2027-01-11");
    expect(melbourneWeekStart("2027-01-18T00:00:00+11:00")).toBe("2027-01-18");
  });

  it("treats intervals as half-open", () => {
    const a = ["2027-01-14T07:00:00+11:00", "2027-01-14T15:00:00+11:00"] as const;
    expect(overlaps(a[0], a[1], "2027-01-14T15:00:00+11:00", "2027-01-14T23:00:00+11:00")).toBe(false);
    expect(overlaps(a[0], a[1], "2027-01-14T14:59:00+11:00", "2027-01-14T23:00:00+11:00")).toBe(true);
  });

  it("counts hours between two times", () => {
    expect(hoursBetween("2027-01-13T23:00:00+11:00", "2027-01-14T07:00:00+11:00")).toBe(8);
  });
});

describe("addMinutes", () => {
  it("moves a time on and keeps the Melbourne offset", async () => {
    const { addMinutes } = await import("@/domain/clock");
    expect(addMinutes("2027-01-14T06:00:00+11:00", 15)).toBe("2027-01-14T06:15:00+11:00");
    expect(addMinutes("2027-01-14T23:30:00+11:00", 60)).toBe("2027-01-15T00:30:00+11:00");
    expect(addMinutes("2027-01-14T06:00:00Z", 0)).toBe("2027-01-14T17:00:00+11:00");
    // Daylight saving ends 4 Apr 2027 at 3 am: the offset follows.
    expect(addMinutes("2027-04-04T01:00:00+11:00", 180)).toBe("2027-04-04T03:00:00+10:00");
  });
});

describe("day labels", () => {
  it("formats a day as weekday, date and month, and knows today", async () => {
    const { formatDay, isSameDay } = await import("@/domain/clock");
    expect(formatDay("2027-01-14T07:00:00+11:00")).toBe("Thu 14 Jan");
    expect(isSameDay("2027-01-14T23:00:00+11:00", "2027-01-14T06:00:00+11:00")).toBe(true);
    expect(isSameDay("2027-01-15T00:00:00+11:00", "2027-01-14T23:59:00+11:00")).toBe(false);
  });
});
