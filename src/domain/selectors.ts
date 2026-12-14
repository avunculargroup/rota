// Read-only views over the seed, the event log and the clock. The board and the
// phone both read from here, so they can never disagree.
import { formatTime, hoursBetween, localDate, overlaps, toMelbourneISO, toMs } from "./clock";
import { AT_RISK_HOURS, acceptedBy, isOpened, offerStatus, shiftStatus, winningAccept } from "./lifecycle";
import { eligibilityFor } from "./rules";
import type {
  DeclineReason, DemoEvent, ISODateTime, OfferStatus, Role, Seed, Shift, ShiftStatus, Site, Unavailability, Worker,
} from "./types";

export type World = { seed: Seed; events: DemoEvent[]; now: ISODateTime };

/** How long a just-filled or withdrawn offer stays on a worker's phone, in simulated minutes. */
export const JUST_CHANGED_MINUTES = 60;

const DECLINE_REASONS: DeclineReason[] = ["too_far", "pay", "already_busy", "other"];
const LIVE: ShiftStatus[] = ["open", "offered", "at_risk"];

const byStart = (a: { shift: Shift }, b: { shift: Shift }) => toMs(a.shift.start) - toMs(b.shift.start);
const siteOf = (seed: Seed, s: Shift) => seed.sites.find((x) => x.id === s.siteId)!;
const roleOf = (seed: Seed, s: Shift) => seed.roles.find((x) => x.id === s.roleId)!;
const workerOf = (seed: Seed, id: string) => seed.workers.find((w) => w.id === id)!;
const shiftEvents = (events: DemoEvent[], shiftId: string) => events.filter((e) => "shiftId" in e && e.shiftId === shiftId);
const displayName = (w: Worker) => `${w.firstName} ${w.lastInitial}.`;

/** Shifts the manager has put up for offer: opened, and not on anyone's roster. */
function openedShifts({ seed, events }: World): Shift[] {
  return seed.shifts.filter((s) => isOpened(events, s.id));
}

// ---------------------------------------------------------------- Board

export type BoardCard = {
  shift: Shift;
  site: Site;
  role: Role;
  status: ShiftStatus;
  offered: number; // workers offered, team and marketplace
  seen: number;
  declined: number; // all declines, with or without a reason
  declinesByReason: Record<DeclineReason, number>;
  hoursToStart: number;
  widened: boolean;
  filledBy: { workerId: string; name: string; minutesToFill: number } | null;
  filledAt: ISODateTime | null;
};

export type Board = {
  at_risk: BoardCard[];
  open: BoardCard[];
  offered: BoardCard[];
  filled: BoardCard[];
  closed: { expired: number; withdrawn: number };
};

export function boardCard(world: World, shift: Shift): BoardCard {
  const { seed, events, now } = world;
  const own = shiftEvents(events, shift.id);
  const offeredTo = new Set(own.flatMap((e) => (e.type === "OffersSent" ? e.workerIds : [])));
  // Answering an offer means they saw it, even if they never opened the details.
  const seenBy = new Set(
    own.flatMap((e) =>
      e.type === "OfferSeen" || e.type === "OfferDeclined" || e.type === "OfferAccepted" ? [e.workerId] : [],
    ),
  );
  const declines = new Map<string, DeclineReason | undefined>();
  for (const e of own) if (e.type === "OfferDeclined") declines.set(e.workerId, e.reason);
  const declinesByReason = Object.fromEntries(DECLINE_REASONS.map((r) => [r, 0])) as Record<DeclineReason, number>;
  for (const reason of declines.values()) if (reason) declinesByReason[reason] += 1;

  const win = winningAccept(own, shift.id);
  const firstOffer = own.find((e) => e.type === "OffersSent");
  return {
    shift,
    site: siteOf(seed, shift),
    role: roleOf(seed, shift),
    status: shiftStatus(events, shift, now),
    offered: offeredTo.size,
    seen: seenBy.size,
    declined: declines.size,
    declinesByReason,
    hoursToStart: hoursBetween(now, shift.start),
    widened: own.some((e) => e.type === "ShiftWidened"),
    filledBy: win
      ? {
          workerId: win.workerId,
          name: displayName(workerOf(seed, win.workerId)),
          minutesToFill: Math.round((toMs(win.at) - toMs(firstOffer?.at ?? win.at)) / 60_000),
        }
      : null,
    filledAt: win?.at ?? null,
  };
}

/** The four board columns, soonest first in each, and a count of closed shifts. */
export function boardColumns(world: World): Board {
  const board: Board = { at_risk: [], open: [], offered: [], filled: [], closed: { expired: 0, withdrawn: 0 } };
  for (const shift of openedShifts(world)) {
    const card = boardCard(world, shift);
    if (card.status === "expired" || card.status === "withdrawn") board.closed[card.status] += 1;
    else board[card.status].push(card);
  }
  for (const col of [board.at_risk, board.open, board.offered, board.filled]) col.sort(byStart);
  return board;
}

// ---------------------------------------------------------------- Worker feed

export type FeedItem = {
  shift: Shift;
  site: Site;
  role: Role;
  offerStatus: OfferStatus; // sent or seen while live; lost or withdrawn just after
  source: "team" | "marketplace";
  travelMinutes: number | null;
  reason: string | null;
};

export type FeedDay = { date: string; items: FeedItem[] }; // date is the Melbourne calendar day

function recentlyHappened(world: World, at: ISODateTime | undefined): boolean {
  if (!at) return false;
  const ago = (toMs(world.now) - toMs(at)) / 60_000;
  return ago >= 0 && ago < JUST_CHANGED_MINUTES;
}

function feedItems(world: World, workerId: string): FeedItem[] {
  const { seed, events, now } = world;
  const worker = workerOf(seed, workerId);
  const items: FeedItem[] = [];
  for (const shift of openedShifts(world)) {
    if (toMs(now) >= toMs(shift.start)) continue; // started: off the phone
    const own = shiftEvents(events, shift.id);
    const sent = own.find((e) => e.type === "OffersSent" && e.workerIds.includes(workerId));
    if (!sent || sent.type !== "OffersSent") continue;
    const status = offerStatus(events, shift.id, workerId)!;

    let show = false;
    let reason: string | null = null;
    if (status === "sent" || status === "seen") {
      const e = eligibilityFor(seed, events, workerId, shift.id);
      show = e.eligible; // re-run every time: marking time unavailable takes it away at once
      reason = e.reason;
    } else if (status === "lost") {
      show = recentlyHappened(world, winningAccept(own, shift.id)?.at);
    } else if (status === "withdrawn") {
      show = recentlyHappened(world, own.find((e) => e.type === "ShiftWithdrawn")?.at);
    }
    if (!show) continue;
    items.push({
      shift,
      site: siteOf(seed, shift),
      role: roleOf(seed, shift),
      offerStatus: status,
      source: sent.pool,
      travelMinutes: worker.travelMinutes[shift.siteId] ?? null,
      reason,
    });
  }
  return items.sort(byStart);
}

/** Live offers a worker can take, grouped by Melbourne day, soonest first. */
export function feedFor(world: World, workerId: string): FeedDay[] {
  const days: FeedDay[] = [];
  for (const item of feedItems(world, workerId)) {
    const date = localDate(item.shift.start);
    const day = days.at(-1);
    if (day?.date === date) day.items.push(item);
    else days.push({ date, items: [item] });
  }
  return days;
}

/** Up to two other live offers in the same role, starting within three days of the shift. */
export function similarShifts(world: World, workerId: string, shiftId: string): FeedItem[] {
  const shift = world.seed.shifts.find((s) => s.id === shiftId)!;
  return feedItems(world, workerId)
    .filter((i) => i.shift.id !== shiftId && i.shift.roleId === shift.roleId)
    .filter((i) => (i.offerStatus === "sent" || i.offerStatus === "seen"))
    .filter((i) => Math.abs(hoursBetween(shift.start, i.shift.start)) <= 72)
    .slice(0, 2);
}

// ---------------------------------------------------------------- My shifts

export type MyShift = {
  shift: Shift;
  site: Site;
  role: Role;
  source: "rostered" | "accepted";
  acceptedAt: ISODateTime | null;
};

/** Rostered and accepted shifts that haven't finished, soonest first. */
export function myShifts(world: World, workerId: string): MyShift[] {
  const { seed, events, now } = world;
  const rosteredIds = new Set(seed.rostered.filter((r) => r.workerId === workerId).map((r) => r.shiftId));
  const acceptedIds = new Set([...acceptedBy(events)].filter(([, w]) => w === workerId).map(([s]) => s));
  return seed.shifts
    .filter((s) => (rosteredIds.has(s.id) || acceptedIds.has(s.id)) && toMs(s.end) > toMs(now))
    .map((shift) => ({
      shift,
      site: siteOf(seed, shift),
      role: roleOf(seed, shift),
      source: acceptedIds.has(shift.id) ? ("accepted" as const) : ("rostered" as const),
      acceptedAt: acceptedIds.has(shift.id) ? (winningAccept(events, shift.id)?.at ?? null) : null,
    }))
    .sort(byStart);
}

// ---------------------------------------------------------------- Not shown / why not

export type NotShownItem = { shift: Shift; site: Site; role: Role; rule: string; reason: string };

/** Shifts a worker could be offered but the rules ruled out, each with the first failing rule in their words. */
function poolCovers(world: World, worker: Worker, shiftId: string): boolean {
  return worker.pool === "team" || shiftEvents(world.events, shiftId).some((e) => e.type === "ShiftWidened");
}

/**
 * Live shifts hidden from a worker, with the first failing rule in their words.
 * Leaves out shifts they declined: they know why those are gone. Marketplace
 * workers only see shifts that have been widened to the marketplace.
 */
export function notShownFor(world: World, workerId: string): NotShownItem[] {
  const { seed, events, now } = world;
  const worker = workerOf(seed, workerId);
  const items: NotShownItem[] = [];
  for (const shift of openedShifts(world)) {
    if (!LIVE.includes(shiftStatus(events, shift, now)) || !poolCovers(world, worker, shift.id)) continue;
    const e = eligibilityFor(seed, events, workerId, shift.id);
    if (e.eligible || e.results.some((r) => r.rule === "declined" && !r.pass)) continue;
    const first = e.results.find((r) => !r.pass)!;
    items.push({ shift, site: siteOf(seed, shift), role: roleOf(seed, shift), rule: first.rule, reason: first.workerFailReason ?? "" });
  }
  return items.sort(byStart);
}

/** Manager-facing reasons one worker can't take a shift. Empty when they can. */
export function whyNot(world: World, shiftId: string, workerId: string): string[] {
  return eligibilityFor(world.seed, world.events, workerId, shiftId)
    .results.filter((r) => !r.pass)
    .map((r) => r.managerReason ?? "");
}

export type NotOffered = { worker: Worker; reasons: string[] };

/**
 * Workers in the shift's pool who can't take it, with the manager-facing reasons.
 * "Declined earlier" is left out (declines show on the card), so someone who only
 * declined isn't listed; someone who declined and marked the time unavailable is.
 */
export function notOffered(world: World, shiftId: string): NotOffered[] {
  return world.seed.workers
    .filter((w) => poolCovers(world, w, shiftId))
    .map((worker) => {
      const results = eligibilityFor(world.seed, world.events, worker.id, shiftId).results;
      return { worker, reasons: results.filter((r) => !r.pass && r.rule !== "declined").map((r) => r.managerReason ?? "") };
    })
    .filter((n) => n.reasons.length > 0);
}

// ---------------------------------------------------------------- Shift details

/**
 * The break line on the details sheet. Sample policy for the demo: shifts over
 * 5 hours get 30 minutes around the middle, to the hour. Not award logic.
 */
export function suggestedBreak(shift: Shift): string | null {
  if (hoursBetween(shift.start, shift.end) <= 5) return null;
  const mid = toMs(shift.start) + (toMs(shift.end) - toMs(shift.start)) / 2;
  return `30 min, around ${formatTime(toMelbourneISO(Math.floor(mid / 3_600_000) * 3_600_000))}`;
}

/** First names of others working at the same site during the shift (privacy: first names only). */
export function alsoOn(world: World, shiftId: string, viewerId: string): string[] {
  const { seed, events } = world;
  const shift = seed.shifts.find((s) => s.id === shiftId)!;
  const holders = new Map<string, string>(seed.rostered.map((r) => [r.shiftId, r.workerId]));
  for (const [s, w] of acceptedBy(events)) holders.set(s, w);
  const names = new Set<string>();
  for (const other of seed.shifts) {
    const workerId = holders.get(other.id);
    if (!workerId || workerId === viewerId || other.id === shiftId || other.siteId !== shift.siteId) continue;
    if (overlaps(other.start, other.end, shift.start, shift.end)) names.add(workerId);
  }
  return seed.workers.filter((w) => names.has(w.id)).map((w) => w.firstName);
}

/** The worker's unavailable windows, seeded and newly marked, soonest first. */
export function unavailabilityFor(world: World, workerId: string): Unavailability[] {
  return [
    ...world.seed.unavailability.filter((u) => u.workerId === workerId),
    ...world.events.flatMap((e) =>
      e.type === "UnavailabilityAdded" && e.workerId === workerId ? [{ workerId, start: e.start, end: e.end }] : [],
    ),
  ].sort((a, b) => toMs(a.start) - toMs(b.start));
}

// ---------------------------------------------------------------- The race

/**
 * Who else could take a shift ahead of the viewer: the first other worker it was offered to
 * whose offer is still live and who can still take it (not since marked unavailable, say).
 */
export function otherTaker(world: World, shiftId: string, viewerId: string): string | null {
  const { seed, events, now } = world;
  const shift = seed.shifts.find((s) => s.id === shiftId);
  if (!shift || !LIVE.includes(shiftStatus(events, shift, now))) return null;
  const offered = events.flatMap((e) => (e.type === "OffersSent" && e.shiftId === shiftId ? e.workerIds : []));
  return (
    offered.find((id) => {
      if (id === viewerId) return false;
      const offer = offerStatus(events, shiftId, id);
      return (offer === "sent" || offer === "seen") && eligibilityFor(seed, events, id, shiftId).eligible;
    }) ?? null
  );
}

/** The race: the first live offer on the viewer's phone that someone else could take first. */
export function raceShift(world: World, viewerId: string): string | null {
  const live = feedFor(world, viewerId)
    .flatMap((d) => d.items)
    .filter((i) => i.offerStatus === "sent" || i.offerStatus === "seen");
  return live.find((i) => otherTaker(world, i.shift.id, viewerId))?.shift.id ?? null;
}

// ---------------------------------------------------------------- Banner

/**
 * The phone's "new shifts" banner as it stands now: of the offers it announced, those the
 * worker can still take. It counts down as they accept or decline, and goes when none are left.
 */
export function bannerNow(world: World, workerId: string, shiftIds: string[]): { text: string; urgent: boolean } | null {
  const live = feedFor(world, workerId)
    .flatMap((d) => d.items)
    .filter((i) => shiftIds.includes(i.shift.id) && (i.offerStatus === "sent" || i.offerStatus === "seen"));
  if (live.length === 0) return null;
  return {
    text: `${live.length} new ${live.length === 1 ? "shift" : "shifts"} you can take`,
    urgent: live.some((i) => hoursBetween(world.now, i.shift.start) <= AT_RISK_HOURS),
  };
}
