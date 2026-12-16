// The 6 am sick-call script for the walkthrough. Plain data: each step says what's
// happening and either adds events or waits for the presenter to do something.
import { localDate, melbourneMidnight, toMelbourneISO } from "./clock";
import { offerStatus, shiftStatus } from "./lifecycle";
import { eligibleWorkerIds } from "./rules";
import type { World } from "./selectors";
import type { DemoEvent, ISODateTime } from "./types";

/**
 * How long Play holds a step before moving on, in real milliseconds: long enough to read
 * the caption and look at what changed. At least MIN_HOLD_MS, or MS_PER_WORD a word.
 */
export const MIN_HOLD_MS = 4_000;
export const MS_PER_WORD = 300;
export function holdMs(caption: string | null): number {
  const words = caption ? caption.trim().split(/\s+/).length : 0;
  return Math.max(MIN_HOLD_MS, words * MS_PER_WORD);
}

export const SICK_CALL_SHIFT = "sh-thu-am-ntc";
export const AT_RISK_SHIFT = "sh-thu-pm-bwk";

export type ScenarioStep = {
  time: string; // Melbourne wall-clock time on the demo day, "06:02"
  say: string; // the caption shown to the presenter
  events?: (world: World, at: ISODateTime) => DemoEvent[];
  waitFor?: (world: World) => boolean; // the step holds until this is true
  /**
   * How the step plays on a phone, where there's no board: its own caption, and a board
   * action the manager takes by themselves so the story doesn't stall.
   */
  phone?: { say?: string; then?: string; managerWidens?: string };
  /** On desktop, where the phone starts hidden, this step brings it into view. */
  showsPhone?: boolean;
  /** Whose phone the step is about, so the controls can offer to show it. */
  viewer?: string;
  /** A waiting step: the one button the story wants pressed, and a line saying so. */
  target?: StoryTarget;
  hint?: string;
  /** A waiting step's caption once the presenter has done it (phone.then on a phone). */
  then?: string;
  /** The caption once the step's viewer is the one on screen (desktop and phone alike). */
  shown?: string;
  /** The shift the step is about: the board keeps it marked so people know where to look. */
  focus: string;
};

export type StoryTarget = { action: "accept"; shiftId: string; workerId: string } | { action: "widen"; shiftId: string };

const live = (world: World, workerId: string) => {
  const o = offerStatus(world.events, SICK_CALL_SHIFT, workerId);
  return o === "sent" || o === "seen";
};
const shift = (world: World, id: string) => world.seed.shifts.find((s) => s.id === id)!;

export const SCENARIO: ScenarioStep[] = [
  {
    time: "06:02",
    say: "Mei calls in sick, so the manager opens her shift: today 7 am – 3 pm at Northcote. It starts in under an hour, so it goes straight to At risk.",
    focus: SICK_CALL_SHIFT,
    phone: { say: "Mei calls in sick, so her manager opens her Thursday shift: 7 am – 3 pm at Northcote." },
    events: (_w, at) => [{ type: "ShiftOpened", at, shiftId: SICK_CALL_SHIFT }],
  },
  {
    time: "06:03",
    say: "The rules run. Only the four team members who can take it get the offer: Priya, Sam, Hamish and Zoe. Priya's phone shows it arriving.",
    focus: SICK_CALL_SHIFT,
    showsPhone: true,
    viewer: "w-priya",
    phone: { say: "Rota checks who can take it. Only four people can, Priya among them, so the offer lands on their phones." },
    events: (w, at) => {
      const team = new Set(w.seed.workers.filter((x) => x.pool === "team").map((x) => x.id));
      const workerIds = eligibleWorkerIds(w.seed, w.events, SICK_CALL_SHIFT).filter((id) => team.has(id));
      return workerIds.length ? [{ type: "OffersSent", at, shiftId: SICK_CALL_SHIFT, workerIds, pool: "team" }] : [];
    },
  },
  {
    time: "06:05",
    say: "Priya, Sam and Hamish open the offer. The card on the board now reads 4 offered · 3 seen.",
    focus: SICK_CALL_SHIFT,
    phone: { say: "Priya, Sam and Hamish have seen the offer. Their manager can see that too." },
    events: (w, at) =>
      ["w-priya", "w-sam", "w-hamish"]
        .filter((id) => offerStatus(w.events, SICK_CALL_SHIFT, id) === "sent")
        .map((workerId) => ({ type: "OfferSeen" as const, at, shiftId: SICK_CALL_SHIFT, workerId })),
  },
  {
    time: "06:09",
    say: "Hamish declines because it's too far. The card counts the decline and keeps his reason.",
    phone: { say: "Hamish says no: it's too far for him. Priya's offer is still open." },
    focus: SICK_CALL_SHIFT,
    events: (w, at) =>
      live(w, "w-hamish") ? [{ type: "OfferDeclined", at, shiftId: SICK_CALL_SHIFT, workerId: "w-hamish", reason: "too_far" }] : [],
  },
  {
    time: "06:11",
    say: "Zoe declines: she's already busy, and marks Thursday unavailable. Rota won't offer her anything else that day.",
    focus: SICK_CALL_SHIFT,
    phone: { say: "Zoe declines: she's already busy, and marks Thursday as unavailable." },
    events: (w, at) => {
      if (!live(w, "w-zoe")) return [];
      // All of Thursday, as the caption says, so nothing else that day goes to her either.
      const day = melbourneMidnight(localDate(shift(w, SICK_CALL_SHIFT).start));
      const nextDay = melbourneMidnight(localDate(day + 36 * 3_600_000));
      return [
        { type: "OfferDeclined", at, shiftId: SICK_CALL_SHIFT, workerId: "w-zoe", reason: "already_busy" },
        { type: "UnavailabilityAdded", at, workerId: "w-zoe", start: toMelbourneISO(day), end: toMelbourneISO(nextDay) },
      ];
    },
  },
  {
    time: "06:14",
    say: "Your turn: tap Accept on Priya's phone.",
    focus: SICK_CALL_SHIFT,
    phone: {
      say: "Your turn: as Priya, tap Accept on Thursday 7 am – 3 pm.",
      then: "It's yours. Mei's manager sees the shift filled straight away.",
    },
    showsPhone: true,
    viewer: "w-priya",
    target: { action: "accept", shiftId: SICK_CALL_SHIFT, workerId: "w-priya" },
    hint: "Tap Accept on Priya's phone to carry on.",
    then: "Priya has it. On the board the shift moves to Filled.",
    waitFor: (w) => shiftStatus(w.events, shift(w, SICK_CALL_SHIFT), w.now) !== "at_risk",
  },
  {
    time: "06:20",
    say: "Brunswick tonight is at risk too: 3 people said it's too far. Click Offer to marketplace on its card.",
    focus: AT_RISK_SHIFT,
    phone: {
      say: "Brunswick tonight is at risk: 3 people said it's too far. The manager offers it to the marketplace.",
      managerWidens: AT_RISK_SHIFT,
    },
    target: { action: "widen", shiftId: AT_RISK_SHIFT },
    hint: "Click Offer to marketplace on the At risk card to carry on.",
    then: "Brunswick tonight goes out to the marketplace, so people outside the team can take it.",
    waitFor: (w) => w.events.some((e) => e.type === "ShiftWidened" && e.shiftId === AT_RISK_SHIFT),
  },
  {
    time: "06:20",
    say: "Noor, a marketplace kitchen hand, now has the offer. Show Noor's phone to see it.",
    phone: { say: "Noor, a marketplace kitchen hand, now has the offer. Show her phone to see it." },
    shown: "This is Noor's phone: Brunswick tonight is waiting for her, marked Marketplace.",
    focus: AT_RISK_SHIFT,
    showsPhone: true,
    viewer: "w-noor",
  },
];

/** "06:02" on the demo's day (the day the clock started), as an ISO time with Melbourne's offset. */
export function scenarioTime(startAt: ISODateTime, time: string): ISODateTime {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return toMelbourneISO(melbourneMidnight(localDate(startAt)) + (h * 60 + m) * 60_000);
}

export type ScenarioState = { next: number; waiting: boolean; playing: boolean; done: boolean };

/** What the story came to, shown once it's over. */
export const SCENARIO_SUMMARY =
  "That's the 6 am sick call. Rota offered Mei's shift only to the four people who could take it, Priya took it with one tap, and the manager sent Brunswick tonight to the marketplace. Nobody made a phone call.";

/** What the story controls show right now. Desktop and phone read the same view. */
export type StoryView = {
  started: boolean; // the story has begun and isn't over
  done: boolean;
  step: ScenarioStep | null; // the step on screen
  index: number; // the step's place in SCENARIO; -1 before the story starts
  stepNo: number; // 1-based; 0 before the story starts
  caption: string | null;
  summary: string | null; // once the story is over
  waiting: boolean; // held until the presenter presses `target`
  target: StoryTarget | null;
  hint: string | null;
  focus: string | null; // the shift the story is about right now
};

export function storyView(scenario: ScenarioState, onPhone: boolean, viewerId?: string): StoryView {
  const { next, waiting, playing, done } = scenario;
  if (next === 0 && !waiting && !done) {
    return {
      started: playing, done: false, step: null, index: -1, stepNo: 0, caption: null, summary: null,
      waiting: false, target: null, hint: null, focus: null,
    };
  }
  const index = done ? SCENARIO.length - 1 : waiting ? next : next - 1;
  const step = SCENARIO[index]!;
  // A waiting step that's behind us has been done: say what happened, not what to do.
  const finished = Boolean(step.waitFor) && !waiting;
  const shown = step.shown && step.viewer === viewerId ? step.shown : undefined;
  const caption =
    shown ??
    (onPhone
      ? (finished ? (step.phone?.then ?? step.phone?.say) : step.phone?.say) ?? (finished ? step.then : undefined) ?? step.say
      : (finished ? step.then : undefined) ?? step.say);
  return {
    started: !done,
    done,
    step,
    index,
    stepNo: index + 1,
    caption,
    summary: done ? SCENARIO_SUMMARY : null,
    waiting,
    target: waiting ? (step.target ?? null) : null,
    hint: waiting ? (step.hint ?? null) : null,
    focus: done ? null : step.focus,
  };
}

/**
 * Whether a shift's Accept and Decline are held back on the phones: the story's shift is
 * the presenter's to take at step 6, so tapping it earlier would skip half the story.
 */
export function storyHolds(scenario: ScenarioState, shiftId: string): boolean {
  if (shiftId !== SICK_CALL_SHIFT || scenario.done) return false;
  const started = scenario.next > 0 || scenario.playing;
  const turn = SCENARIO.findIndex((st) => st.target?.action === "accept");
  const reached = scenario.next > turn || (scenario.next === turn && scenario.waiting);
  return started && !reached;
}
