// Who can take each open shift at the start of the demo (Thu 6 am, seed events applied).
// Fails until T3 implements the rules. If a seed edit changes this table, the demo has changed.
import { describe, expect, it } from "vitest";
import { eligibleWorkerIds } from "@/domain/rules";
import { seed } from "@/seed/seed";

const EXPECTED: Record<string, string[]> = {
  // Jordan unavailable Thu, Lena overlaps, Tom over hours, Kate no break, Zoe/Aisha/Noor/Ben wrong site.
  "sh-wed-night-cbg": ["priya", "sam", "hamish", "ravi"],
  // The sick call. Jordan: availability. Aisha: qualification. Tom: hours. Lena: overlap. Ravi: site. Kate: break.
  "sh-thu-am-ntc": ["priya", "sam", "hamish", "zoe"],
  // Hamish, Ravi and Kate declined. Sam: less than 10 h before his Fri 7 am. Noor arrives when it's widened.
  "sh-thu-pm-bwk": ["zoe", "noor"],
  // Sam overlaps his own Fri 7 am shift.
  "sh-fri-am-ntc": ["priya", "hamish", "zoe", "jordan", "lena", "kate"],
  // Filled by Sam (his own shift doesn't count against him).
  "sh-fri-am-cbg": ["sam", "hamish", "ravi"],
  // Sam: back-to-back with his Fri 7 am, so no break.
  "sh-fri-pm-ntc": ["priya", "hamish", "zoe", "jordan", "lena", "kate"],
  "sh-sat-am-cbg": ["priya", "sam", "hamish", "jordan", "lena", "ravi"],
  "sh-sat-pm-bwk": ["sam", "hamish", "zoe", "ravi", "kate", "ben"],
  // Lena declined. Tom still over hours.
  "sh-sun-am-cbg": ["priya", "sam", "hamish", "jordan", "ravi"],
  "sh-sun-pm-ntc": ["sam", "hamish", "zoe", "kate", "noor"],
  // New week, so Tom is back. Priya: back-to-back with her Mon 7 am.
  "sh-mon-pm-ntc": ["sam", "hamish", "zoe", "jordan", "tom", "lena", "kate"],
  // Cleaner needs no certificate, so Aisha and Noor can take it.
  "sh-tue-am-ntc": ["priya", "sam", "hamish", "zoe", "jordan", "aisha", "tom", "lena", "kate", "noor"],
  "sh-tue-pm-cbg": ["priya", "sam", "hamish", "jordan", "tom", "lena", "ravi"],
  "sh-wed-am-bwk": ["sam", "hamish", "zoe", "ravi", "kate", "noor"],
};

const rosteredIds = new Set(seed.rostered.map((r) => r.shiftId));

describe("eligible workers per seeded shift", () => {
  it("covers every open shift", () => {
    expect(Object.keys(EXPECTED).sort()).toEqual(seed.shifts.filter((s) => !rosteredIds.has(s.id)).map((s) => s.id).sort());
  });

  it.each(Object.entries(EXPECTED))("%s", (shiftId, expected) => {
    const actual = eligibleWorkerIds(seed, seed.events, shiftId).map((id) => id.replace(/^w-/, ""));
    expect(actual.sort()).toEqual([...expected].sort());
  });
});
