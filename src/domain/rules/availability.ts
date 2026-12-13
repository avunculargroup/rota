import { overlaps, weekdayName } from "../clock";
import type { Rule } from "./index";

/** Passes when no unavailability window overlaps the shift. */
export const availability: Rule = ({ shift, unavailability }) => {
  const day = weekdayName(shift.start);
  const blocked = unavailability.some((u) => overlaps(u.start, u.end, shift.start, shift.end));
  return blocked
    ? { rule: "availability", pass: false, managerReason: `Unavailable ${day}` }
    : { rule: "availability", pass: true, workerReason: `You're free ${day}` };
};
