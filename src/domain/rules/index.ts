// Eligibility engine: six deterministic rules and one reason line. No AI, no randomness.
import type {
  DemoEvent, Eligibility, Role, RuleId, RuleResult, Seed, Shift, Site, Unavailability, Worker,
} from "../types";
import { availability } from "./availability";
import { declined } from "./declined";
import { hours } from "./hours";
import { overlap } from "./overlap";
import { qualification } from "./qualification";
import { site } from "./site";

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

const RULES: Rule[] = [availability, overlap, qualification, site, hours, declined];

/**
 * Which passing rule's line the worker sees: the first in this order that has one.
 * A product choice, kept in one place to vary in testing. Most specific first: the
 * first three only speak up when something nearby makes them worth saying, and
 * site always has a line, so it's the fallback.
 */
export const REASON_ORDER: RuleId[] = ["overlap", "hours", "availability", "qualification", "site"];

export function pickReason(results: RuleResult[]): string | null {
  return (
    REASON_ORDER.map((id) => results.find((r) => r.rule === id)).find((r) => r?.workerReason)?.workerReason ?? null
  );
}

export function checkEligibility(ctx: RuleContext): Eligibility {
  const results = RULES.map((rule) => rule(ctx));
  const eligible = results.every((r) => r.pass);
  const reason = eligible ? pickReason(results) : null;
  return { workerId: ctx.worker.id, shiftId: ctx.shift.id, eligible, results, reason };
}

/** Who currently holds each shift taken through an offer: the latest accept not undone or cancelled. */
export function acceptedBy(events: DemoEvent[]): Map<string, string> {
  const winners = new Map<string, string>();
  for (const e of events) {
    if (e.type === "OfferAccepted") winners.set(e.shiftId, e.workerId);
    if ((e.type === "AcceptUndone" || e.type === "ShiftCancelledByWorker") && winners.get(e.shiftId) === e.workerId) {
      winners.delete(e.shiftId);
    }
  }
  return winners;
}

function byId<T extends { id: string }>(xs: T[], id: string, what: string): T {
  const x = xs.find((v) => v.id === id);
  if (!x) throw new Error(`Unknown ${what}: ${id}`);
  return x;
}

/** Builds the rule context for one worker and one shift from the seed and the events so far. */
export function buildRuleContext(seed: Seed, events: DemoEvent[], workerId: string, shiftId: string): RuleContext {
  const worker = byId(seed.workers, workerId, "worker");
  const shift = byId(seed.shifts, shiftId, "shift");
  const winners = acceptedBy(events);
  const theirShiftIds = new Set([
    ...seed.rostered.filter((r) => r.workerId === workerId).map((r) => r.shiftId),
    ...[...winners].filter(([, w]) => w === workerId).map(([s]) => s),
  ]);
  return {
    worker,
    shift,
    role: byId(seed.roles, shift.roleId, "role"),
    site: byId(seed.sites, shift.siteId, "site"),
    workerShifts: seed.shifts.filter((s) => theirShiftIds.has(s.id)),
    unavailability: [
      ...seed.unavailability.filter((u) => u.workerId === workerId),
      ...events.flatMap((e) =>
        e.type === "UnavailabilityAdded" && e.workerId === workerId ? [{ workerId, start: e.start, end: e.end }] : [],
      ),
    ],
    hasDeclined: events.some((e) => e.type === "OfferDeclined" && e.shiftId === shiftId && e.workerId === workerId),
  };
}

export function eligibilityFor(seed: Seed, events: DemoEvent[], workerId: string, shiftId: string): Eligibility {
  return checkEligibility(buildRuleContext(seed, events, workerId, shiftId));
}

/** Ids of every worker, team or marketplace, who passes all six rules for a shift, given the events so far. */
export function eligibleWorkerIds(seed: Seed, events: DemoEvent[], shiftId: string): string[] {
  return seed.workers.filter((w) => eligibilityFor(seed, events, w.id, shiftId).eligible).map((w) => w.id);
}
