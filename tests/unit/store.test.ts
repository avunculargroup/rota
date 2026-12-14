import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { offerStatus, shiftStatus } from "@/domain/lifecycle";
import { bannerNow, boardColumns, feedFor, myShifts, notOffered } from "@/domain/selectors";
import { createDemoStore, UNDO_MS, worldOf } from "@/store/useDemoStore";

const SICK = "sh-thu-am-ntc";
const BWK = "sh-thu-pm-bwk";

function setup() {
  const store = createDemoStore();
  const s = () => store.getState();
  const world = () => worldOf(s());
  const shift = (id: string) => s().seed.shifts.find((x) => x.id === id)!;
  const status = (id: string) => shiftStatus(s().events, shift(id), s().now);
  const feedIds = (workerId = s().viewerWorkerId) => feedFor(world(), workerId).flatMap((d) => d.items.map((i) => i.shift.id));
  return { store, s, world, status, feedIds };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("demo store", () => {
  it("starts from the seed at Thu 6 am with Priya's phone", () => {
    const { s } = setup();
    expect(s()).toMatchObject({ now: "2027-01-14T06:00:00+11:00", viewerWorkerId: "w-priya", undo: null, banner: null, aiSummaryEnabled: false });
    expect(s().events).toEqual(s().seed.events);
  });

  it("opens a shift and offers it to the team workers who can take it, with a banner", () => {
    const { s, status } = setup();
    s().advanceClock(2);
    s().openShift(SICK);
    const added = s().events.slice(s().seed.events.length);
    expect(added).toEqual([
      { type: "ShiftOpened", at: "2027-01-14T06:02:00+11:00", shiftId: SICK },
      { type: "OffersSent", at: "2027-01-14T06:02:00+11:00", shiftId: SICK, workerIds: ["w-priya", "w-sam", "w-hamish", "w-zoe"], pool: "team" },
    ]);
    expect(status(SICK)).toBe("at_risk");
    // Priya also has two unseen offers from Wednesday.
    expect(s().banner).toEqual({
      text: "3 new shifts you can take", urgent: true, shiftIds: ["sh-thu-am-ntc", "sh-fri-pm-ntc", "sh-sun-am-cbg"],
    });
  });

  it("counts the banner down as Priya takes the shifts it announced", () => {
    const { s, world } = setup();
    s().openShift(SICK);
    const banner = () => bannerNow(world(), "w-priya", s().banner!.shiftIds);
    expect(banner()).toEqual({ text: "3 new shifts you can take", urgent: true });
    s().accept(SICK);
    expect(banner()).toEqual({ text: "2 new shifts you can take", urgent: false });
    s().decline("sh-fri-pm-ntc");
    s().decline("sh-sun-am-cbg");
    expect(banner()).toBeNull();
  });

  it("marks an offer seen once, for the viewer", () => {
    const { s } = setup();
    s().openShift(SICK);
    s().markSeen(SICK);
    s().markSeen(SICK);
    expect(s().events.filter((e) => e.type === "OfferSeen" && e.shiftId === SICK)).toHaveLength(1);
    expect(offerStatus(s().events, SICK, "w-priya")).toBe("seen");
  });

  it("accepts, shows undo for 10 seconds, and fills the shift", () => {
    const { s, world, status, feedIds } = setup();
    s().openShift(SICK);
    expect(s().accept(SICK)).toBe("accepted");
    expect(status(SICK)).toBe("filled");
    expect(s().undo).toMatchObject({ shiftId: SICK, workerId: "w-priya" });
    expect(feedIds()).not.toContain(SICK);
    expect(myShifts(world(), "w-priya").map((m) => m.shift.id)).toContain(SICK);
    expect(boardColumns(world()).filled.map((c) => c.shift.id)).toContain(SICK);

    vi.advanceTimersByTime(UNDO_MS);
    expect(s().undo).toBeNull();
  });

  it("undoes inside the window and puts the offer back", () => {
    const { s, status, feedIds } = setup();
    s().openShift(SICK);
    s().accept(SICK);
    vi.advanceTimersByTime(UNDO_MS - 1);
    s().undoAccept();
    expect(s().events.at(-1)).toMatchObject({ type: "AcceptUndone", shiftId: SICK, workerId: "w-priya" });
    expect(s().undo).toBeNull();
    expect(status(SICK)).not.toBe("filled");
    expect(feedIds()).toContain(SICK);
  });

  it("does nothing when undo is tapped too late", () => {
    const { s, status } = setup();
    s().openShift(SICK);
    s().accept(SICK);
    vi.advanceTimersByTime(UNDO_MS);
    const before = s().events.length;
    s().undoAccept();
    expect(s().events).toHaveLength(before);
    expect(status(SICK)).toBe("filled");
  });

  it("loses the race when someone else accepted first, and appends nothing", () => {
    const { s, feedIds } = setup();
    s().openShift(SICK);
    s().simulateOtherAccept(SICK);
    expect(s().events.at(-1)).toMatchObject({ type: "OfferAccepted", shiftId: SICK, workerId: "w-sam" });
    const before = s().events.length;
    expect(s().accept(SICK)).toBe("lost");
    expect(s().events).toHaveLength(before);
    expect(s().undo).toBeNull();
    expect(offerStatus(s().events, SICK, "w-priya")).toBe("lost");
    expect(feedIds()).toContain(SICK); // stays on the phone as "Just filled"
  });

  it("only lets one worker win", () => {
    const { s } = setup();
    s().openShift(SICK);
    s().simulateOtherAccept(SICK);
    s().simulateOtherAccept(SICK);
    expect(s().events.filter((e) => e.type === "OfferAccepted" && e.shiftId === SICK)).toHaveLength(1);
  });

  it("declines with a reason and can mark the time unavailable", () => {
    const { s, world, feedIds } = setup();
    s().openShift(SICK);
    s().setViewer("w-zoe");
    s().decline(SICK, "already_busy");
    const shift = s().seed.shifts.find((x) => x.id === SICK)!;
    s().markUnavailable(shift.start, shift.end);
    expect(feedIds()).not.toContain(SICK);
    const card = boardColumns(world()).at_risk.find((c) => c.shift.id === SICK)!;
    expect(card.declinesByReason.already_busy).toBe(1);
    expect(notOffered(world(), SICK).find((n) => n.worker.id === "w-zoe")?.reasons).toEqual(["Unavailable Thursday"]);
  });

  it("widens an at-risk shift to the marketplace", () => {
    const { s, world, status, feedIds } = setup();
    s().advanceClock(20);
    s().widen(BWK);
    expect(s().events.slice(-2)).toEqual([
      { type: "ShiftWidened", at: "2027-01-14T06:20:00+11:00", shiftId: BWK },
      { type: "OffersSent", at: "2027-01-14T06:20:00+11:00", shiftId: BWK, workerIds: ["w-noor"], pool: "marketplace" },
    ]);
    expect(status(BWK)).toBe("offered");
    expect(boardColumns(world()).offered[0]).toMatchObject({ shift: { id: BWK }, widened: true });
    s().setViewer("w-noor");
    expect(feedIds()).toEqual([BWK]);
    expect(feedFor(world(), "w-noor")[0]!.items[0]!.source).toBe("marketplace");
  });

  it("re-offers a cancelled shift to the team, leaving out whoever cancelled", () => {
    const { s, world, status } = setup();
    s().openShift(SICK);
    s().accept(SICK);
    vi.advanceTimersByTime(UNDO_MS);
    s().cancelMyShift(SICK, "Feeling unwell");
    const [cancel, reoffer] = s().events.slice(-2);
    expect(cancel).toMatchObject({ type: "ShiftCancelledByWorker", shiftId: SICK, workerId: "w-priya", reason: "Feeling unwell" });
    expect(reoffer).toMatchObject({ type: "OffersSent", shiftId: SICK, workerIds: ["w-sam", "w-hamish", "w-zoe"], pool: "team" });
    expect(status(SICK)).not.toBe("filled");
    expect(myShifts(world(), "w-priya").map((m) => m.shift.id)).not.toContain(SICK);
  });

  it("ignores cancelling a shift the viewer doesn't hold", () => {
    const { s } = setup();
    const before = s().events.length;
    s().cancelMyShift("sh-r-priya-mon", "Busy");
    s().cancelMyShift(SICK, "Busy");
    expect(s().events).toHaveLength(before);
  });

  it("withdraws a shift", () => {
    const { s, status } = setup();
    s().withdraw("sh-fri-pm-ntc");
    expect(status("sh-fri-pm-ntc")).toBe("withdrawn");
  });

  it("advances the clock", () => {
    const { s, status } = setup();
    expect(status("sh-fri-am-ntc")).toBe("open");
    s().advanceClock(60 * 14);
    expect(s().now).toBe("2027-01-14T20:00:00+11:00");
    expect(status("sh-fri-am-ntc")).toBe("at_risk");
  });

  it("switches the viewer and clears their banner", () => {
    const { s } = setup();
    s().openShift(SICK);
    s().setViewer("w-sam");
    expect(s().viewerWorkerId).toBe("w-sam");
    expect(s().banner).toBeNull();
  });

  it("resets to the seed and cancels a pending undo", () => {
    const { s } = setup();
    s().advanceClock(30);
    s().openShift(SICK);
    s().accept(SICK);
    s().setViewer("w-sam");
    s().reset();
    expect(s()).toMatchObject({ now: "2027-01-14T06:00:00+11:00", viewerWorkerId: "w-priya", undo: null, banner: null });
    expect(s().events).toEqual(s().seed.events);
    vi.advanceTimersByTime(UNDO_MS);
    expect(s().undo).toBeNull();
  });
});
