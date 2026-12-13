import type { Rule } from "./index";

/** Passes when they haven't declined this shift. */
export const declined: Rule = ({ hasDeclined }) =>
  hasDeclined ? { rule: "declined", pass: false, managerReason: "Declined earlier", workerFailReason: "You said no to this one" } : { rule: "declined", pass: true };
