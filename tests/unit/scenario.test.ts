import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shiftStatus } from "@/domain/lifecycle";
import { holdMs, MIN_HOLD_MS, MS_PER_WORD, SCENARIO, SCENARIO_SUMMARY, storyHolds, storyView } from "@/domain/scenario";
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
  });

  it("holds each step long enough to read: at least 4 seconds, or 0.3 seconds a word", () => {
    expect(MIN_HOLD_MS).toBe(4_000);
    expect(holdMs("Hamish declines.")).toBe(4_000);
    expect(holdMs(Array(20).fill("word").join(" "))).toBe(20 * MS_PER_WORD);
    expect(holdMs(null)).toBe(4_000);
    for (const st of SCENARIO) expect(holdMs(st.say)).toBeGreaterThanOrEqual(MIN_HOLD_MS);
  });

  it("marks the shift each step is about: Mei's until Priya takes it, then Brunswick tonight", () => {
    expect(SCENARIO.map((st) => st.focus)).toEqual([SICK, SICK, SICK, SICK, SICK, SICK, BWK, BWK]);
  });

  it("brings the phone in at step 2, when the offer reaches Priya", () => {
    expect(SCENARIO[1]).toMatchObject({ showsPhone: true, viewer: "w-priya" });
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

  it("after the presenter's action, shows what happened and waits for Next", () => {
    const { s, steps } = setup();
    s().play();
    vi.advanceTimersByTime(120_000);
    expect(s().scenario).toMatchObject({ next: 5, waiting: true, playing: true });
    s().accept(SICK);
    expect(s().scenario).toMatchObject({ next: 6, waiting: false, playing: false });
    vi.advanceTimersByTime(120_000);
    expect(s().scenario.next).toBe(6); // nothing moves until Next
    steps(1);
    expect(s().scenario).toMatchObject({ next: 6, waiting: true }); // step 7 waits for the widen
  });

  it("clears the accept toast when the story moves on, so it doesn't cover the next step", () => {
    const { s, steps } = setup();
    steps(6);
    s().accept(SICK);
    expect(s().undo).not.toBeNull();
    steps(1);
    expect(s().undo).toBeNull();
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

  it("Back rebuilds the story up to the step before, and asks for the presenter's action again", () => {
    const { s, card, steps } = setup();
    steps(5);
    s().back();
    expect(s().scenario).toMatchObject({ next: 4, waiting: false, playing: false });
    expect(card(SICK).declinesByReason).toMatchObject({ too_far: 1 });
    expect(card(SICK).declinesByReason.already_busy ?? 0).toBe(0);
    expect(s().now).toBe("2027-01-14T06:09:00+11:00");

    // From step 7, Back goes to Priya's turn, waiting for Accept again.
    steps(2);
    s().accept(SICK);
    steps(1);
    expect(s().scenario).toMatchObject({ next: 6, waiting: true });
    s().back();
    expect(s().scenario).toMatchObject({ next: 5, waiting: true });
    expect(card(SICK).status).toBe("at_risk");

    // From the end, Back goes to step 7, with Priya's accept replayed.
    s().accept(SICK);
    steps(1);
    s().widen(BWK);
    steps(1);
    expect(s().scenario.done).toBe(true);
    s().back();
    expect(s().scenario).toMatchObject({ next: 6, waiting: true, done: false });
    expect(card(SICK).filledBy?.name).toBe("Priya S.");
    expect(s().undo).toBeNull();
  });

  it("Back from step 1 returns to the start", () => {
    const { s, steps } = setup();
    steps(1);
    s().back();
    expect(s().scenario).toEqual({ next: 0, waiting: false, playing: false, done: false });
    expect(s().events).toEqual(s().seed.events);
  });

  it("holds Priya's Accept on Mei's shift until her turn, and only while the story runs", () => {
    const at = (next: number, more: Partial<{ waiting: boolean; playing: boolean; done: boolean }> = {}) =>
      ({ next, waiting: false, playing: false, done: false, ...more });
    expect(storyHolds(at(0), SICK)).toBe(false); // before the story
    expect(storyHolds(at(2), SICK)).toBe(true);
    expect(storyHolds(at(5), SICK)).toBe(true); // step 5 on screen
    expect(storyHolds(at(5, { waiting: true }), SICK)).toBe(false); // step 6: her turn
    expect(storyHolds(at(2), "sh-fri-pm-ntc")).toBe(false); // other offers stay open
    expect(storyHolds(at(8, { done: true }), SICK)).toBe(false);
  });

  it("never moves the clock backwards", () => {
    const { s, steps } = setup();
    s().advanceClock(30);
    steps(1);
    expect(s().now).toBe("2027-01-14T06:30:00+11:00");
  });

  it("plays each step for its reading time, then holds at a wait", () => {
    const { s } = setup();
    s().play();
    expect(s().scenario).toMatchObject({ next: 1, playing: true }); // step 1 straight away
    const step1 = holdMs(storyView(s().scenario, false).caption);
    vi.advanceTimersByTime(step1 - 1);
    expect(s().scenario.next).toBe(1); // not before it's had its time
    vi.advanceTimersByTime(1);
    expect(s().scenario.next).toBe(2);
    vi.advanceTimersByTime(120_000);
    expect(s().scenario).toMatchObject({ next: 5, waiting: true, playing: true });
  });

  it("Next while playing gives the step it shows its full reading time", () => {
    const { s } = setup();
    s().play();
    vi.advanceTimersByTime(MIN_HOLD_MS - 1);
    s().step(); // Next: step 2
    const step2 = holdMs(storyView(s().scenario, false).caption);
    vi.advanceTimersByTime(step2 - 1);
    expect(s().scenario.next).toBe(2);
    vi.advanceTimersByTime(1);
    expect(s().scenario.next).toBe(3);
  });

  it("pauses and resets", () => {
    const { s } = setup();
    s().play();
    vi.advanceTimersByTime(MIN_HOLD_MS * 3);
    s().pause();
    const at = s().scenario.next;
    vi.advanceTimersByTime(120_000);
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

  it("ends on Noor's offer and a summary, with nothing left to press in the story", () => {
    expect(storyView(at(8, { done: true }), false)).toMatchObject({
      started: false, done: true, stepNo: 8, target: null, summary: SCENARIO_SUMMARY, focus: null,
    });
    expect(SCENARIO.at(-1)!.viewer).toBe("w-noor");
  });

  it("stops asking to show Noor's phone once it's on screen", () => {
    expect(storyView(at(8, { done: true }), false, "w-priya").caption).toMatch(/Show Noor's phone/);
    expect(storyView(at(8, { done: true }), false, "w-noor").caption).toMatch(/^This is Noor's phone/);
    expect(storyView(at(8, { done: true }), true, "w-noor").caption).toMatch(/^This is Noor's phone/);
  });
});

