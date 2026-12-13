// Eligibility engine. The six rules and checkEligibility arrive in T3.
import type { DemoEvent, Eligibility, Role, RuleResult, Seed, Shift, Site, Unavailability, Worker } from "../types";

export type RuleContext = {
  worker: Worker;
  shift: Shift;
  role: Role;
  site: Site;
  workerShifts: Shift[]; // shifts already rostered or accepted
  unavailability: Unavailability[]; // this worker's windows
  hasDeclined: boolean;
};

export type Rule = (ctx: RuleContext) => RuleResult;

export function checkEligibility(_ctx: RuleContext): Eligibility {
  throw new Error("checkEligibility is not implemented yet (T3)");
}

/** Ids of every worker, team or marketplace, who passes all six rules for a shift, given the events so far. */
export function eligibleWorkerIds(_seed: Seed, _events: DemoEvent[], _shiftId: string): string[] {
  throw new Error("eligibleWorkerIds is not implemented yet (T3)");
}
