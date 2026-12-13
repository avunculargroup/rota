// Shift and offer status, derived from the event log. Nothing here is stored or edited.
import { hoursBetween, toMs } from "./clock";
import type { DemoEvent, ISODateTime, OfferStatus, Shift, ShiftStatus } from "./types";

/** A shift is at risk when it's unfilled this close to its start. Configurable per the PRD. */
export const AT_RISK_HOURS = 12;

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

/** The current winner's accept event for a shift, if it's filled. */
export function winningAccept(events: DemoEvent[], shiftId: string): Extract<DemoEvent, { type: "OfferAccepted" }> | null {
  let win: Extract<DemoEvent, { type: "OfferAccepted" }> | null = null;
  for (const e of events) {
    if (!("shiftId" in e) || e.shiftId !== shiftId) continue;
    if (e.type === "OfferAccepted") win = e;
    if ((e.type === "AcceptUndone" || e.type === "ShiftCancelledByWorker") && win?.workerId === e.workerId) win = null;
  }
  return win;
}

const forShift = (events: DemoEvent[], shiftId: string) => events.filter((e) => "shiftId" in e && e.shiftId === shiftId);

export function isOpened(events: DemoEvent[], shiftId: string): boolean {
  return events.some((e) => e.type === "ShiftOpened" && e.shiftId === shiftId);
}

/**
 * Worked out in this order: withdrawn, filled, expired, at risk, offered, open.
 * A shift the manager has widened to the marketplace counts as offered, not at
 * risk: they've acted on it (PRD FR-10: "the card returns to Offered").
 */
export function shiftStatus(events: DemoEvent[], shift: Shift, now: ISODateTime): ShiftStatus {
  const own = forShift(events, shift.id);
  if (own.some((e) => e.type === "ShiftWithdrawn")) return "withdrawn";
  if (winningAccept(own, shift.id)) return "filled";
  if (toMs(now) >= toMs(shift.start)) return "expired";
  const widened = own.some((e) => e.type === "ShiftWidened");
  if (!widened && hoursBetween(now, shift.start) <= AT_RISK_HOURS) return "at_risk";
  if (own.some((e) => e.type === "OffersSent")) return "offered";
  return "open";
}

/** One worker's offer: accepted, lost, declined, withdrawn, seen or sent. Null if they were never offered it. */
export function offerStatus(events: DemoEvent[], shiftId: string, workerId: string): OfferStatus | null {
  const own = forShift(events, shiftId);
  if (!own.some((e) => e.type === "OffersSent" && e.workerIds.includes(workerId))) return null;
  const win = winningAccept(own, shiftId);
  if (win?.workerId === workerId) return "accepted";
  if (win) return "lost";
  if (own.some((e) => e.type === "OfferDeclined" && e.workerId === workerId)) return "declined";
  if (own.some((e) => e.type === "ShiftWithdrawn")) return "withdrawn";
  if (own.some((e) => e.type === "OfferSeen" && e.workerId === workerId)) return "seen";
  return "sent";
}
