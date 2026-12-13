import { formatTimeRange, overlaps, toMs, weekdayName } from "../clock";
import type { Rule } from "./index";

const DAY_MS = 86_400_000;

/** Passes when none of their other shifts overlaps this one. */
export const overlap: Rule = ({ shift, workerShifts }) => {
  const others = workerShifts.filter((s) => s.id !== shift.id);
  const clash = others.find((s) => overlaps(s.start, s.end, shift.start, shift.end));
  if (clash) {
    return { rule: "overlap", pass: false, managerReason: `Already working ${formatTimeRange(clash.start, clash.end)}` };
  }
  // Only worth saying when they have a shift within a day either side.
  const gap = (s: { start: string; end: string }) =>
    Math.max(toMs(shift.start) - toMs(s.end), toMs(s.start) - toMs(shift.end));
  const nearby = others.filter((s) => gap(s) < DAY_MS).sort((a, b) => gap(a) - gap(b))[0];
  return nearby
    ? { rule: "overlap", pass: true, workerReason: `Doesn't clash with your ${weekdayName(nearby.start)} shift` }
    : { rule: "overlap", pass: true };
};
