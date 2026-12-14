"use client";

import { AT_RISK_HOURS } from "@/domain/lifecycle";
import { demoStore, useDemoStore } from "@/store/useDemoStore";
import { Button } from "@/components/ui/Button";
import { useRaceShift } from "./useRaceShift";
import { WorkerOptions } from "./WorkerOptions";

const strip = "flex min-h-tap flex-wrap items-center gap-x-2 gap-y-2";
const small = "min-h-tap px-4 text-meta";

type BoardControlsProps = { phoneOpen: boolean; onTogglePhone: () => void };

/** Above the board (desktop): move the clock, so shifts close to starting turn At risk; show or hide the phone. */
export function BoardControls({ phoneOpen, onTogglePhone }: BoardControlsProps) {
  const { advanceClock } = demoStore.getState();
  return (
    <section aria-label="Board controls" className={strip}>
      <span className="text-meta font-semibold">Skip ahead</span>
      <Button className={small} onClick={() => advanceClock(15)}>15 min</Button>
      <Button className={small} onClick={() => advanceClock(60)}>1 hour</Button>
      <span className="text-meta text-muted">Shifts within {AT_RISK_HOURS} hours of starting turn At risk.</span>
      <Button
        variant={phoneOpen ? "secondary" : "primary"}
        className={`${small} ml-auto`}
        aria-expanded={phoneOpen}
        aria-controls="pane-phone"
        onClick={onTogglePhone}
      >
        {phoneOpen ? "Hide the phone" : "See the worker\u2019s phone"}
      </Button>
    </section>
  );
}

/** Above the phone (desktop): whose phone it is, and a lost race. */
export function PhoneControls() {
  const seed = useDemoStore((s) => s.seed);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const raceShift = useRaceShift();
  const { setViewer, simulateOtherAccept } = demoStore.getState();
  return (
    <section aria-label="Phone controls" className={strip}>
      <label className="flex items-center gap-2 whitespace-nowrap text-meta font-semibold">
        View as
        <select
          value={viewerId}
          onChange={(e) => setViewer(e.target.value)}
          className="min-h-tap rounded-md border-[1.5px] border-line-strong bg-surface px-3 text-meta font-semibold text-ink"
        >
          <WorkerOptions workers={seed.workers} />
        </select>
      </label>
      <button
        type="button"
        disabled={!raceShift}
        title="Another worker accepts the first open offer on this phone"
        onClick={() => raceShift && simulateOtherAccept(raceShift)}
        className="min-h-tap cursor-pointer whitespace-nowrap rounded-pill px-2 text-meta font-semibold text-accent disabled:cursor-not-allowed disabled:text-muted"
      >
        Someone else takes it
      </button>
    </section>
  );
}
