import type { Rule } from "./index";

/** Passes when they're approved for the shift's site. */
export const site: Rule = ({ worker, site }) =>
  worker.siteIds.includes(site.id)
    ? { rule: "site", pass: true, workerReason: `You've worked at ${site.name} before` }
    : { rule: "site", pass: false, managerReason: `Not approved for ${site.name}`, workerFailReason: `You're not set up to work at ${site.name} yet` };
