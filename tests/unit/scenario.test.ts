import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shiftStatus } from "@/domain/lifecycle";
import { SCENARIO, SCENARIO_STEP_MS, storyView } from "@/domain/scenario";
import { boardColumns, feedFor, notOffered, otherTaker, raceShift } from "@/domain/selectors";
import { createDemoStore, worldOf } from "@/store/useDemoStore";

const SICK = "sh-thu-am-ntc";
const BWK = "sh-thu-pm-bwk";

function setup() {
  const store = createDemoStore();
  const s = () => store.getState();
  const world = () => worldOf(s());
  const card = (id: string) => {
    const b = boardColumns(world());
    return [...b.at_risk, ...b.open, ...b.offered, ...b.filled].find((c) => c.shift.id === id)!;
  };
  const steps = (n: number) => {
    for (let i = 0; i < n; i++) s().step();
  };
  return { s, world, card, steps };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("the sick-call scenario", () => {
  it("has eight steps, two of which wait for the presenter", () => {
    expect(SCENARIO).toHaveLength(8);
    expect(SCENARIO.filter((st) => st.waitFor).map((st) => st.time)).toEqual(["06:14", "06:20"]);
    expect(SCENARIO_STEP_MS).toBe(2500);
  });

  it("1. opens the sick-call shift at 6:02", () => {
    const { s, steps } = setup();
    steps(1);
    expect(s().now).toBe("2027-01-14T06:02:00+11:00");
    expect(s().events.at(-1)).toEqual({ type: "ShiftOpened", at: "2027-01-14T06:02:00+11:00", shiftId: SICK });
  });

  it("2. runs the rules at 6:03 and offers it to Priya, Sam, Hamish and Zoe, with Priya's banner", () => {
    const { s, steps } = setup();
    steps(2);
    expect(s().events.at(-1)).toEqual({
      type: "OffersSent", at: "2027-01-14T06:03:00+11:00", shiftId: SICK,
      workerIds: ["w-priya", "w-sam", "w-hamish", "w-zoe"], pool: "team",
    });
    expect(s().banner?.urgent).toBe(true);
  });

  it("3. has Priya, Sam and Hamish see it: 4 offered, 3 seen", () => {
    const { card, steps } = setup();
    steps(3);
    expect(card(SICK)).toMatchObject({ offered: 4, seen: 3, declined: 0 });
  });

  it("4–5. Hamish says too far; Zoe says already busy and marks Thursday unavailable", () => {
    const { s, world, card, steps } = setup();
    steps(5);
    expect(s().now).toBe("2027-01-14T06:11:00+11:00");
    expect(card(SICK).declinesByReason).toMatchObject({ too_far: 1, already_busy: 1 });
    expect(notOffered(world(), SICK).find((n) => n.worker.id === "w-zoe")?.reasons).toEqual(["Unavailable Thursday"]);
    expect(feedFor(world(), "w-zoe").flatMap((d) => d.items.map((i) => i.shift.id))).not.toContain(SICK);
  });

  it("6. waits at 6:14 for the presenter to accept on Priya's phone", () => {
    const { s, card, steps } = setup();
    steps(6);
    expect(s().now).toBe("2027-01-14T06:14:00+11:00");
    expect(s().scenario).toMatchObject({ next: 5, waiting: true });
    const before = s().events.length;
    steps(3);
    expect(s().events).toHaveLength(before);
    expect(s().scenario.next).toBe(5);

    expect(s().accept(SICK)).toBe("accepted");
    expect(card(SICK).filledBy).toMatchObject({ name: "Priya S.", minutesToFill: 11 });
    expect(s().scenario).toMatchObject({ next: 6, waiting: false });
  });

  it("carries on by itself after the presenter's action, even when paused", () => {
    const { s, steps } = setup();
    steps(6);
    expect(s().scenario).toMatchObject({ next: 5, waiting: true, playing: false });
    s().accept(SICK);
    expect(s().scenario).toMatchObject({ next: 6, waiting: false, playing: true });
    vi.advanceTimersByTime(SCENARIO_STEP_MS);
    expect(s().scenario).toMatchObject({ next: 6, waiting: true }); // step 7 waits for the widen
  });

  it("Zoe's busy Thursday keeps her out of Brunswick tonight, so no one else can take it from Noor", () => {
    const { s, world, steps } = setup();
    steps(6);
    s().accept(SICK);
    s().step();
    s().widen(BWK);
    s().step();
    s().setViewer("w-noor");
    expect(otherTaker(world(), BWK, "w-noor")).toBeNull();
    expect(raceShift(world(), "w-noor")).toBeNull();
    s().simulateOtherAccept(BWK);
    expect(shiftStatus(s().events, s().seed.shifts.find((x) => x.id === BWK)!, s().now)).toBe("offered");
  });

  it("7–8. moves to 6:20, waits for Offer to marketplace, then Noor has it", () => {
    const { s, world, steps } = setup();
    steps(6);
    s().accept(SICK);
    steps(2);
    expect(s().now).toBe("2027-01-14T06:20:00+11:00");
    expect(s().scenario).toMatchObject({ next: 6, waiting: true });
    s().widen(BWK); // carries on by itself
    expect(s().scenario).toMatchObject({ next: 7, waiting: false });
    s().step();
    expect(s().scenario).toMatchObject({ next: 8, done: true });
    expect(shiftStatus(s().events, s().seed.shifts.find((x) => x.id === BWK)!, s().now)).toBe("offered");
    expect(feedFor(world(), "w-noor").flatMap((d) => d.items.map((i) => i.shift.id))).toEqual([BWK]);
  });

  it("on a phone, the manager offers Brunswick to the marketplace by themselves", () => {
    const { s, world, steps } = setup();
    s().setScenarioOnPhone(true);
    steps(6);
    s().accept(SICK);
    steps(1);
    expect(s().scenario).toMatchObject({ next: 7, waiting: false });
    s().step();
    expect(s().scenario).toMatchObject({ next: 8, done: true });
    expect(feedFor(world(), "w-noor").flatMap((d) => d.items.map((i) => i.shift.id))).toEqual([BWK]);
  });

  it("every step has a phone caption, and none mentions the board", () => {
    for (const st of SCENARIO) {
      const say = st.phone?.say ?? st.say;
      expect(say).not.toMatch(/board/i);
    }
  });

  it("never moves the clock backwards", () => {
    const { s, steps } = setup();
    s().advanceClock(30);
    steps(1);
    expect(s().now).toBe("2027-01-14T06:30:00+11:00");
  });

  it("plays a step every 2.5 seconds, pauses at a wait, and carries on after the accept", () => {
    const { s } = setup();
    s().play();
    expect(s().scenario.playing).toBe(true);
    vi.advanceTimersByTime(SCENARIO_STEP_MS * 10);
    expect(s().scenario).toMatchObject({ next: 5, waiting: true, playing: true });
    s().accept(SICK);
    vi.advanceTimersByTime(SCENARIO_STEP_MS * 2);
    expect(s().scenario).toMatchObject({ next: 6, waiting: true });
    s().widen(BWK);
    vi.advanceTimersByTime(SCENARIO_STEP_MS * 3);
    expect(s().scenario).toMatchObject({ done: true, playing: false });
  });

  it("pauses and resets", () => {
    const { s } = setup();
    s().play();
    vi.advanceTimersByTime(SCENARIO_STEP_MS * 2);
    s().pause();
    const at = s().scenario.next;
    vi.advanceTimersByTime(SCENARIO_STEP_MS * 4);
    expect(s().scenario.next).toBe(at);
    s().reset();
    expect(s().scenario).toEqual({ next: 0, waiting: false, playing: false, done: false });
    expect(s().events).toEqual(s().seed.events);
  });
});

describe("the story view", () => {
  const at = (next: number, more: Partial<{ waiting: boolean; playing: boolean; done: boolean }> = {}) =>
    ({ next, waiting: false, playing: false, done: false, ...more });

  it("has nothing to say before the story starts", () => {
    expect(storyView(at(0), false)).toMatchObject({ started: false, stepNo: 0, caption: null, target: null });
  });

  it("at a wait, names the one button to press and how to carry on", () => {
    const v = storyView(at(5, { waiting: true }), false);
    expect(v).toMatchObject({ started: true, stepNo: 6, waiting: true });
    expect(v.target).toEqual({ action: "accept", shiftId: SICK, workerId: "w-priya" });
    expect(v.hint).toMatch(/Accept on Priya's phone/);
    expect(storyView(at(6, { waiting: true }), false).target).toEqual({ action: "widen", shiftId: BWK });
  });

  it("once done, a waiting step says what happened instead of what to do", () => {
    expect(storyView(at(6), false).caption).toMatch(/^Priya has it/);
    expect(storyView(at(6), true).caption).toMatch(/^It's yours/);
    // On a phone step 7 never waits: the manager widens by themselves.
    expect(storyView(at(7), true).caption).toBe(SCENARIO[6]!.phone!.say);
  });

  it("ends on Noor's offer, with nothing left to press in the story", () => {
    expect(storyView(at(8, { done: true }), false)).toMatchObject({ started: false, done: true, stepNo: 8, target: null });
    expect(SCENARIO.at(-1)!.viewer).toBe("w-noor");
  });
});

