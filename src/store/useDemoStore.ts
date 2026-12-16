// One Zustand store for the whole demo: the seed, an append-only event log and a
// simulated clock. Every status on screen comes from a selector over those three.
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { addMinutes, hoursBetween, toMs } from "@/domain/clock";
import { AT_RISK_HOURS, offerStatus, shiftStatus, winningAccept } from "@/domain/lifecycle";
import { eligibleWorkerIds } from "@/domain/rules";
import { holdMs, SCENARIO, scenarioTime, storyView } from "@/domain/scenario";
import { feedFor, otherTaker, type World } from "@/domain/selectors";
import type { DeclineReason, DemoEvent, ISODateTime, Seed } from "@/domain/types";
import { seed as defaultSeed } from "@/seed/seed";

/** The undo window, in real milliseconds (not the simulated clock). */
export const UNDO_MS = 10_000;

export type DemoState = {
  seed: Seed;
  events: DemoEvent[];
  now: ISODateTime; // simulated clock
  viewerWorkerId: string; // whose phone the worker pane shows
  undo: { shiftId: string; workerId: string; expiresAtMs: number } | null; // real time
  banner: { text: string; urgent: boolean; shiftIds: string[] } | null; // shiftIds: the new offers it announced
  aiSummaryEnabled: boolean; // T11 is deferred: always false for now
  scenario: { next: number; waiting: boolean; playing: boolean; done: boolean }; // the sick-call script
  scenarioOnPhone: boolean; // no board on screen: the manager's board steps run by themselves
};

export type DemoActions = {
  openShift(shiftId: string): void;
  markSeen(shiftId: string): void;
  accept(shiftId: string): "accepted" | "lost";
  undoAccept(): void;
  decline(shiftId: string, reason?: DeclineReason): void;
  markUnavailable(start: ISODateTime, end: ISODateTime): void;
  cancelMyShift(shiftId: string, reason: string): void;
  widen(shiftId: string): void;
  withdraw(shiftId: string): void;
  simulateOtherAccept(shiftId: string): void;
  advanceClock(minutes: number): void;
  setViewer(workerId: string): void;
  dismissBanner(): void;
  step(): void; // runs the next scenario step, or checks a waiting one
  back(): void; // goes back one step, replaying the story up to it
  play(): void; // moves on by itself, holding each step long enough to read (holdMs), and stopping at waits
  pause(): void;
  reset(): void;
  setScenarioOnPhone(onPhone: boolean): void;
};

export type DemoStore = DemoState & DemoActions;

export const worldOf = (s: Pick<DemoState, "seed" | "events" | "now">): World => ({ seed: s.seed, events: s.events, now: s.now });

function initialState(seed: Seed): DemoState {
  return {
    seed,
    events: [...seed.events],
    now: seed.startAt,
    viewerWorkerId: "w-priya",
    undo: null,
    banner: null,
    aiSummaryEnabled: false,
    scenario: { next: 0, waiting: false, playing: false, done: false },
    scenarioOnPhone: false,
  };
}

export function createDemoStore(seed: Seed = defaultSeed) {
  let undoTimer: ReturnType<typeof setTimeout> | null = null;
  const clearUndoTimer = () => {
    if (undoTimer) clearTimeout(undoTimer);
    undoTimer = null;
  };
  let playTimer: ReturnType<typeof setTimeout> | null = null;
  const clearPlayTimer = () => {
    if (playTimer) clearTimeout(playTimer);
    playTimer = null;
  };

  return createStore<DemoStore>()((set, get) => {
    const append = (...events: DemoEvent[]) => set((s) => ({ events: [...s.events, ...events] }));
    const shiftById = (id: string) => get().seed.shifts.find((x) => x.id === id);

    /** One banner per batch that reaches the viewer, counting all their unseen offers. */
    const bannerAfter = (shiftId: string, workerIds: string[]) => {
      const s = get();
      if (!workerIds.includes(s.viewerWorkerId)) return;
      const unseen = feedFor(worldOf(s), s.viewerWorkerId).flatMap((d) => d.items).filter((i) => i.offerStatus === "sent");
      if (unseen.length === 0) return;
      const shift = shiftById(shiftId)!;
      set({
        banner: {
          text: `${unseen.length} new ${unseen.length === 1 ? "shift" : "shifts"} you can take`,
          urgent: hoursBetween(s.now, shift.start) <= AT_RISK_HOURS,
          shiftIds: unseen.map((i) => i.shift.id),
        },
      });
    };

    /** Sends offers to every eligible worker in a pool, leaving out anyone listed. */
    const sendOffers = (shiftId: string, pool: "team" | "marketplace", leaveOut: string[] = []) => {
      const s = get();
      const poolIds = new Set(s.seed.workers.filter((w) => w.pool === pool).map((w) => w.id));
      const workerIds = eligibleWorkerIds(s.seed, s.events, shiftId).filter((id) => poolIds.has(id) && !leaveOut.includes(id));
      if (workerIds.length === 0) return;
      append({ type: "OffersSent", at: s.now, shiftId, workerIds, pool });
      bannerAfter(shiftId, workerIds);
    };

    /** While playing, the next step comes once there's been time to read this one. */
    const scheduleNext = () => {
      clearPlayTimer();
      const s = get();
      if (!s.scenario.playing || s.scenario.waiting || s.scenario.done) return;
      const { caption } = storyView(s.scenario, s.scenarioOnPhone, s.viewerWorkerId);
      playTimer = setTimeout(() => {
        playTimer = null;
        get().step();
      }, holdMs(caption));
    };

    /**
     * The presenter did what a waiting step asked: move past it and say what happened. The story
     * then waits for Next, so the result stays on screen for as long as people want to look at it.
     */
    const carryOn = () => {
      const { scenario } = get();
      const st = SCENARIO[scenario.next];
      if (!scenario.waiting || !st?.waitFor?.(worldOf(get()))) return;
      const done = scenario.next + 1 >= SCENARIO.length;
      clearPlayTimer();
      set({ scenario: { next: scenario.next + 1, waiting: false, playing: false, done } });
    };

    /** Replaying the story for Back: does what a waiting step asked, as the presenter would have. */
    const doTarget = (index: number) => {
      const target = SCENARIO[index]?.target;
      if (!target) return;
      if (target.action === "widen") return get().widen(target.shiftId);
      append({ type: "OfferAccepted", at: get().now, shiftId: target.shiftId, workerId: target.workerId });
      carryOn();
    };

    return {
      ...initialState(seed),

      openShift(shiftId) {
        const s = get();
        if (!shiftById(shiftId) || s.events.some((e) => e.type === "ShiftOpened" && e.shiftId === shiftId)) return;
        append({ type: "ShiftOpened", at: s.now, shiftId });
        sendOffers(shiftId, "team");
      },

      markSeen(shiftId) {
        const s = get();
        if (offerStatus(s.events, shiftId, s.viewerWorkerId) !== "sent") return;
        append({ type: "OfferSeen", at: s.now, shiftId, workerId: s.viewerWorkerId });
      },

      accept(shiftId) {
        const s = get();
        const shift = shiftById(shiftId);
        const live = shift && ["open", "offered", "at_risk"].includes(shiftStatus(s.events, shift, s.now));
        const offer = offerStatus(s.events, shiftId, s.viewerWorkerId);
        // In one store this check-then-append is atomic; a server would need a conditional write.
        if (!live || (offer !== "sent" && offer !== "seen")) return "lost";
        const workerId = s.viewerWorkerId;
        append({ type: "OfferAccepted", at: s.now, shiftId, workerId });
        clearUndoTimer();
        set({ undo: { shiftId, workerId, expiresAtMs: Date.now() + UNDO_MS } });
        undoTimer = setTimeout(() => {
          undoTimer = null;
          if (get().undo?.shiftId === shiftId) set({ undo: null });
        }, UNDO_MS);
        carryOn();
        return "accepted";
      },

      undoAccept() {
        const { undo, events, now } = get();
        if (!undo || Date.now() >= undo.expiresAtMs) return;
        clearUndoTimer();
        set({ undo: null });
        if (winningAccept(events, undo.shiftId)?.workerId !== undo.workerId) return;
        append({ type: "AcceptUndone", at: now, shiftId: undo.shiftId, workerId: undo.workerId });
      },

      decline(shiftId, reason) {
        const s = get();
        const offer = offerStatus(s.events, shiftId, s.viewerWorkerId);
        if (offer !== "sent" && offer !== "seen") return;
        append({ type: "OfferDeclined", at: s.now, shiftId, workerId: s.viewerWorkerId, ...(reason ? { reason } : {}) });
      },

      markUnavailable(start, end) {
        const s = get();
        append({ type: "UnavailabilityAdded", at: s.now, workerId: s.viewerWorkerId, start, end });
      },

      cancelMyShift(shiftId, reason) {
        const s = get();
        const workerId = s.viewerWorkerId;
        // Only shifts taken through an offer; rostered shifts are out of scope for the demo.
        if (winningAccept(s.events, shiftId)?.workerId !== workerId) return;
        if (s.undo?.shiftId === shiftId) {
          clearUndoTimer();
          set({ undo: null });
        }
        append({ type: "ShiftCancelledByWorker", at: s.now, shiftId, workerId, reason });
        sendOffers(shiftId, "team", [workerId]);
      },

      widen(shiftId) {
        const s = get();
        const shift = shiftById(shiftId);
        if (!shift || !["open", "offered", "at_risk"].includes(shiftStatus(s.events, shift, s.now))) return;
        if (s.events.some((e) => e.type === "ShiftWidened" && e.shiftId === shiftId)) return;
        append({ type: "ShiftWidened", at: s.now, shiftId });
        sendOffers(shiftId, "marketplace");
        carryOn();
      },

      withdraw(shiftId) {
        const s = get();
        const shift = shiftById(shiftId);
        if (!shift || shiftStatus(s.events, shift, s.now) === "withdrawn") return;
        append({ type: "ShiftWithdrawn", at: s.now, shiftId });
      },

      simulateOtherAccept(shiftId) {
        const s = get();
        const other = otherTaker(worldOf(s), shiftId, s.viewerWorkerId);
        if (other) append({ type: "OfferAccepted", at: s.now, shiftId, workerId: other });
      },

      advanceClock(minutes) {
        set((s) => ({ now: addMinutes(s.now, minutes) }));
      },

      setViewer(workerId) {
        if (!get().seed.workers.some((w) => w.id === workerId)) return;
        set({ viewerWorkerId: workerId, banner: null });
      },

      dismissBanner() {
        set({ banner: null });
      },

      step() {
        const s = get();
        const { next, done } = s.scenario;
        const st = SCENARIO[next];
        if (done || !st) return;
        // Undo is off while the story plays, so the accept toast has said its piece: clear it off the next step.
        if (s.undo) {
          clearUndoTimer();
          set({ undo: null });
        }
        // The clock follows the script, but never goes backwards.
        const at = scenarioTime(s.seed.startAt, st.time);
        if (toMs(at) > toMs(s.now)) set({ now: at });
        if (s.scenarioOnPhone && st.phone?.managerWidens) get().widen(st.phone.managerWidens);
        const world = worldOf(get());
        if (st.waitFor && !st.waitFor(world)) {
          set({ scenario: { ...get().scenario, waiting: true } });
          return;
        }
        const added = st.waitFor ? [] : (st.events?.(world, get().now) ?? []);
        if (added.length) append(...added);
        for (const e of added) if (e.type === "OffersSent") bannerAfter(e.shiftId, e.workerIds);
        const isDone = next + 1 >= SCENARIO.length;
        set({ scenario: { next: next + 1, waiting: false, playing: isDone ? false : get().scenario.playing, done: isDone } });
        // Next while playing restarts the hold, so the step it shows gets its full reading time too.
        scheduleNext();
      },

      back() {
        const s = get();
        const { index } = storyView(s.scenario, s.scenarioOnPhone);
        if (index < 0) return;
        // Events can't be taken back, so rebuild the story from the start up to the step before.
        clearUndoTimer();
        clearPlayTimer();
        set({ ...initialState(s.seed), scenarioOnPhone: s.scenarioOnPhone });
        for (let i = 0; i < index; i++) {
          get().step();
          if (get().scenario.waiting && i < index - 1) doTarget(i);
        }
      },

      play() {
        const s = get();
        if (s.scenario.done || s.scenario.playing) return;
        set({ scenario: { ...s.scenario, playing: true } });
        get().step(); // the next step now, then one each time there's been time to read it
      },

      pause() {
        clearPlayTimer();
        set({ scenario: { ...get().scenario, playing: false } });
      },

      reset() {
        clearUndoTimer();
        clearPlayTimer();
        set({ ...initialState(get().seed), scenarioOnPhone: get().scenarioOnPhone });
      },

      setScenarioOnPhone(onPhone) {
        set({ scenarioOnPhone: onPhone });
      },
    };
  });
}

export type DemoStoreApi = ReturnType<typeof createDemoStore>;

/** The app's one store. Tests make their own with createDemoStore(). */
export const demoStore = createDemoStore();

export function useDemoStore<T>(selector: (s: DemoStore) => T): T {
  return useStore(demoStore, selector);
}
