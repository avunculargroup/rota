// Time helpers. Times are ISO strings with offsets; everything a person reads
// is worked out in Australia/Melbourne, so the demo reads the same on any machine.

import type { ISODateTime } from "./types";

export const TIME_ZONE = "Australia/Melbourne";
const HOUR_MS = 3_600_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const partsFormatter = new Intl.DateTimeFormat("en-AU", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  weekday: "long",
});

type LocalParts = { year: number; month: number; day: number; hour: number; minute: number; weekday: string };

/** Wall-clock parts of an instant in Melbourne. */
export function localParts(iso: ISODateTime | number): LocalParts {
  const parts = partsFormatter.formatToParts(typeof iso === "number" ? iso : Date.parse(iso));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")) % 24,
    minute: Number(get("minute")),
    weekday: get("weekday"),
  };
}

export const toMs = (iso: ISODateTime): number => Date.parse(iso);

export function hoursBetween(start: ISODateTime, end: ISODateTime): number {
  return (toMs(end) - toMs(start)) / HOUR_MS;
}

/** Half-open intervals: [aStart, aEnd) and [bStart, bEnd). */
export function overlaps(aStart: ISODateTime, aEnd: ISODateTime, bStart: ISODateTime, bEnd: ISODateTime): boolean {
  return toMs(aStart) < toMs(bEnd) && toMs(bStart) < toMs(aEnd);
}

/** "Thursday" */
export function weekdayName(iso: ISODateTime): string {
  return localParts(iso).weekday;
}

/** "7 am", "11:30 am", "12 pm" */
export function formatTime(iso: ISODateTime): string {
  const { hour, minute } = localParts(iso);
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const mm = minute === 0 ? "" : `:${String(minute).padStart(2, "0")}`;
  return `${h12}${mm} ${hour < 12 ? "am" : "pm"}`;
}

/** "7 am – 3 pm" */
export function formatTimeRange(start: ISODateTime, end: ISODateTime): string {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

/** "2027-01-02" -> "2 Jan" */
export function formatDayMonth(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${d} ${MONTHS[(m ?? 1) - 1]}`;
}

/** Melbourne calendar date of an instant: "2027-01-14" */
export function localDate(iso: ISODateTime | number): string {
  const { year, month, day } = localParts(iso);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** The Monday that starts the Melbourne week of an instant: "2027-01-11" */
export function melbourneWeekStart(iso: ISODateTime): string {
  const order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const back = order.indexOf(localParts(iso).weekday);
  const d = new Date(`${localDate(iso)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

/** The instant Melbourne's calendar day `date` begins, in ms. Handles daylight saving. */
export function melbourneMidnight(date: string): number {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const utc = Date.UTC(y, m - 1, d);
  const offsetAt = (ms: number) => {
    const p = localParts(ms);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - ms;
  };
  const guess = utc - offsetAt(utc);
  return utc - offsetAt(guess);
}

/** Hours between two intervals that don't overlap (negative when they do). */
export function gapHours(a: { start: ISODateTime; end: ISODateTime }, b: { start: ISODateTime; end: ISODateTime }): number {
  return Math.max(toMs(b.start) - toMs(a.end), toMs(a.start) - toMs(b.end)) / HOUR_MS;
}

/** An instant as an ISO string with Melbourne's offset at that moment: "2027-01-14T06:15:00+11:00". */
export function toMelbourneISO(ms: number): ISODateTime {
  const p = localParts(ms);
  const offsetMin = Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 60_000) * 60_000) / 60_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const sign = offsetMin >= 0 ? "+" : "-";
  const off = Math.abs(offsetMin);
  return `${localDate(ms)}T${pad(p.hour)}:${pad(p.minute)}:00${sign}${pad(Math.floor(off / 60))}:${pad(off % 60)}`;
}

/** Moves a time on by whole minutes, keeping the Melbourne offset. */
export function addMinutes(iso: ISODateTime, minutes: number): ISODateTime {
  return toMelbourneISO(toMs(iso) + minutes * 60_000);
}

const dayFormatter = new Intl.DateTimeFormat("en-AU", { timeZone: TIME_ZONE, weekday: "short", day: "numeric", month: "short" });

/** "Thu 14 Jan" */
export function formatDay(iso: ISODateTime): string {
  const parts = dayFormatter.formatToParts(toMs(iso));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("weekday")} ${get("day")} ${get("month")}`;
}

/** Same Melbourne calendar day. */
export function isSameDay(a: ISODateTime, b: ISODateTime): boolean {
  return localDate(a) === localDate(b);
}

/** The board's clock readout: "Thu 14 Jan, 6:20 am" */
export function formatClock(iso: ISODateTime): string {
  return `${formatDay(iso)}, ${formatTime(iso)}`;
}

/** A shift's day as the board says it: "Tonight" or "Today" for today, otherwise "Fri". */
export function relativeDay(iso: ISODateTime, now: ISODateTime): string {
  if (isSameDay(iso, now)) return localParts(iso).hour >= 15 ? "Tonight" : "Today";
  return weekdayName(iso).slice(0, 3);
}

/** "11 min", "20 h", "2 days": rounded to the largest sensible unit. */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h`;
  return `${Math.round(hours / 24)} days`;
}

/** An unavailability window: "Thu 14 Jan, all day" or "Thu 14 Jan, 7 am – 3 pm". */
export function formatWindow(start: ISODateTime, end: ISODateTime): string {
  const p = localParts(start);
  const wholeDay = p.hour === 0 && p.minute === 0 && toMs(end) === melbourneMidnight(localDate(toMs(start) + 36 * 3_600_000));
  return `${formatDay(start)}, ${wholeDay ? "all day" : formatTimeRange(start, end)}`;
}
