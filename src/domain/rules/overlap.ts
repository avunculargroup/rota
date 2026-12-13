import { formatTimeRange, gapHours, overlaps, weekdayName } from "../clock";
import type { Rule } from "./index";

/** Passes when none of their other shifts overlaps this one. */
export const overlap: Rule = ({ shift, workerShifts }) => {
  const others = workerShifts.filter((s) => s.id !== shift.id);
  const clash = others.find((s) => overlaps(s.start, s.end, shift.start, shift.end));
  if (clash) {
    const when = formatTimeRange(clash.start, clash.end);
    return { rule: "overlap", pass: false, managerReason: `Already working ${when}`, workerFailReason: `You're already working ${when}` };
  }
  // Only worth saying when they have a shift within a day either side.
  const gap = (s: { start: string; end: string }) => gapHours(s, shift);
  const nearby = others.filter((s) => gap(s) < 24).sort((a, b) => gap(a) - gap(b))[0];
  return nearby
    ? { rule: "overlap", pass: true, workerReason: `Doesn't clash with your ${weekdayName(nearby.start)} shift` }
    : { rule: "overlap", pass: true };
};
