import { hoursBetween, melbourneWeekStart, toMs, weekdayName } from "../clock";
import type { Rule } from "./index";

/**
 * Passes when this shift keeps their Monday-to-Sunday total within their limit
 * (shifts count in the week they start), and leaves at least their minimum break
 * before and after their nearest shifts. Overlaps are the overlap rule's job.
 * "Keeps you under 38 hours" only says something when they already have hours that week.
 */
export const hours: Rule = ({ worker, shift, workerShifts }) => {
  const others = workerShifts.filter((s) => s.id !== shift.id);
  const week = melbourneWeekStart(shift.start);
  const already = others
    .filter((s) => melbourneWeekStart(s.start) === week)
    .reduce((sum, s) => sum + hoursBetween(s.start, s.end), 0);
  const total = already + hoursBetween(shift.start, shift.end);
  const limit = worker.weeklyHoursLimit;
  if (total > limit) return { rule: "hours", pass: false, managerReason: `Would go over ${limit} hours` };

  const before = others
    .filter((s) => toMs(s.end) <= toMs(shift.start))
    .sort((a, b) => toMs(b.end) - toMs(a.end))[0];
  const after = others
    .filter((s) => toMs(s.start) >= toMs(shift.end))
    .sort((a, b) => toMs(a.start) - toMs(b.start))[0];
  const min = worker.minBreakHours;
  if (before && hoursBetween(before.end, shift.start) < min) {
    return { rule: "hours", pass: false, managerReason: `Less than ${min} h break after ${weekdayName(before.start)} shift` };
  }
  if (after && hoursBetween(shift.end, after.start) < min) {
    return { rule: "hours", pass: false, managerReason: `Less than ${min} h break before ${weekdayName(after.start)} shift` };
  }
  return already > 0
    ? { rule: "hours", pass: true, workerReason: `Keeps you under ${limit} hours this week` }
    : { rule: "hours", pass: true };
};
