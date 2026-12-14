// The 6 am sick-call script for the walkthrough. Plain data: each step says what's
// happening and either adds events or waits for the presenter to do something.
import { localDate, melbourneMidnight, toMelbourneISO } from "./clock";
import { offerStatus, shiftStatus } from "./lifecycle";
import { eligibleWorkerIds } from "./rules";
import type { World } from "./selectors";
import type { DemoEvent, ISODateTime } from "./types";

/** Play runs one step this often, in real milliseconds. */
export const SCENARIO_STEP_MS = 2_500;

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
  phone?: { say?: string; managerWidens?: string };
  /** On desktop, where the phone starts hidden, this step brings it into view. */
  showsPhone?: boolean;
};

const live = (world: World, workerId: string) => {
  const o = offerStatus(world.events, SICK_CALL_SHIFT, workerId);
  return o === "sent" || o === "seen";
};
const shift = (world: World, id: string) => world.seed.shifts.find((s) => s.id === id)!;

export const SCENARIO: ScenarioStep[] = [
  {
    time: "06:02",
    say: "Mei calls in sick. The manager opens Thursday 7 am – 3 pm at Northcote.",
    phone: { say: "Mei calls in sick, so her manager opens her Thursday shift: 7 am – 3 pm at Northcote." },
    events: (_w, at) => [{ type: "ShiftOpened", at, shiftId: SICK_CALL_SHIFT }],
  },
  {
    time: "06:03",
    say: "The rules run. Only the four team members who can take it get the offer: Priya, Sam, Hamish and Zoe.",
    phone: { say: "Rota checks who can take it. Only four people can, Priya among them, so the offer lands on their phones." },
    events: (w, at) => {
      const team = new Set(w.seed.workers.filter((x) => x.pool === "team").map((x) => x.id));
      const workerIds = eligibleWorkerIds(w.seed, w.events, SICK_CALL_SHIFT).filter((id) => team.has(id));
      return workerIds.length ? [{ type: "OffersSent", at, shiftId: SICK_CALL_SHIFT, workerIds, pool: "team" }] : [];
    },
  },
  {
    time: "06:05",
    say: "Priya, Sam and Hamish see the offer. The board shows 4 offered · 3 seen.",
    phone: { say: "Priya, Sam and Hamish have seen the offer. Their manager can see that too." },
    events: (w, at) =>
      ["w-priya", "w-sam", "w-hamish"]
        .filter((id) => offerStatus(w.events, SICK_CALL_SHIFT, id) === "sent")
        .map((workerId) => ({ type: "OfferSeen" as const, at, shiftId: SICK_CALL_SHIFT, workerId })),
  },
  {
    time: "06:09",
    say: "Hamish declines: too far.",
    events: (w, at) =>
      live(w, "w-hamish") ? [{ type: "OfferDeclined", at, shiftId: SICK_CALL_SHIFT, workerId: "w-hamish", reason: "too_far" }] : [],
  },
  {
    time: "06:11",
    say: "Zoe declines: already busy, and marks Thursday unavailable. The why-not list now shows her reason.",
    phone: { say: "Zoe declines: she's already busy, and marks Thursday as unavailable." },
    events: (w, at) => {
      if (!live(w, "w-zoe")) return [];
      const s = shift(w, SICK_CALL_SHIFT);
      return [
        { type: "OfferDeclined", at, shiftId: SICK_CALL_SHIFT, workerId: "w-zoe", reason: "already_busy" },
        { type: "UnavailabilityAdded", at, workerId: "w-zoe", start: s.start, end: s.end },
      ];
    },
  },
  {
    time: "06:14",
    say: "Your turn: tap Accept on Priya's phone.",
    phone: { say: "Your turn: as Priya, tap Accept on Thursday 7 am – 3 pm." },
    showsPhone: true,
    waitFor: (w) => shiftStatus(w.events, shift(w, SICK_CALL_SHIFT), w.now) !== "at_risk",
  },
  {
    time: "06:20",
    say: "Brunswick tonight is at risk: 3 said too far. Click Offer to marketplace on the board.",
    phone: {
      say: "Brunswick tonight is at risk: 3 people said it's too far. The manager offers it to the marketplace.",
      managerWidens: AT_RISK_SHIFT,
    },
    waitFor: (w) => w.events.some((e) => e.type === "ShiftWidened" && e.shiftId === AT_RISK_SHIFT),
  },
  {
    time: "06:20",
    say: "Noor, a marketplace kitchen hand, now has the offer. Pick Noor A. as the viewer to see it on her phone.",
    phone: { say: "Noor, a marketplace kitchen hand, now has the offer. Switch to her phone to see it." },
    showsPhone: true,
  },
];

/** "06:02" on the demo's day (the day the clock started), as an ISO time with Melbourne's offset. */
export function scenarioTime(startAt: ISODateTime, time: string): ISODateTime {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return toMelbourneISO(melbourneMidnight(localDate(startAt)) + (h * 60 + m) * 60_000);
}
