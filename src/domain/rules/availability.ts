import { gapHours, overlaps, weekdayName } from "../clock";
import type { Rule } from "./index";

/**
 * Passes when no unavailability window overlaps the shift. "You're free Thursday"
 * only says something when they've marked time unavailable within a day of it.
 */
export const availability: Rule = ({ shift, unavailability }) => {
  const day = weekdayName(shift.start);
  if (unavailability.some((u) => overlaps(u.start, u.end, shift.start, shift.end))) {
    return { rule: "availability", pass: false, managerReason: `Unavailable ${day}`, workerFailReason: `You marked ${day} as unavailable` };
  }
  const nearby = unavailability.some((u) => gapHours(u, shift) < 24);
  return nearby
    ? { rule: "availability", pass: true, workerReason: `You're free ${day}` }
    : { rule: "availability", pass: true };
};
