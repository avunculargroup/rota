import { formatDayMonth, melbourneMidnight, toMs } from "../clock";
import type { Rule } from "./index";

function dayAfter(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Passes when the role needs no qualification, or they hold it and it's still
 * current at the shift's end. `expiresOn` is the last day it's valid, in Melbourne.
 */
export const qualification: Rule = ({ worker, shift, role, qualificationName }) => {
  if (!role.qualificationId) return { rule: "qualification", pass: true };
  const held = worker.qualifications.find((q) => q.qualificationId === role.qualificationId);
  if (!held) {
    return {
      rule: "qualification", pass: false,
      managerReason: `Not qualified for ${role.name}`,
      workerFailReason: `This role needs a ${qualificationName ?? "qualification"}`,
    };
  }
  if (held.expiresOn && toMs(shift.end) > melbourneMidnight(dayAfter(held.expiresOn))) {
    const on = formatDayMonth(held.expiresOn);
    return {
      rule: "qualification", pass: false,
      managerReason: `Qualification expired ${on}`,
      workerFailReason: `Your ${qualificationName ?? "qualification"} expired ${on}`,
    };
  }
  return { rule: "qualification", pass: true, workerReason: `You're qualified for ${role.name}` };
};
