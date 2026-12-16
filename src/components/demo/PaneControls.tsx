"use client";

import { demoStore, useDemoStore } from "@/store/useDemoStore";
import { Button } from "@/components/ui/Button";
import { RaceControl } from "./RaceControl";
import { WorkerOptions } from "./WorkerOptions";

const small = "min-h-tap px-4 text-meta";

type BoardControlsProps = { phoneOpen: boolean; onTogglePhone: () => void };

/** Above the board (desktop): show or hide the worker's phone. The clock lives in the top bar. */
export function BoardControls({ phoneOpen, onTogglePhone }: BoardControlsProps) {
  return (
    <section aria-label="Board controls" className="flex min-h-tap items-center justify-end">
      <Button className={small} aria-expanded={phoneOpen} aria-controls="pane-phone" onClick={onTogglePhone}>
        {phoneOpen ? "Hide the phone" : "See the worker’s phone"}
      </Button>
    </section>
  );
}

/** Above the phone (desktop): whose phone it is, and a lost race. Same labels as the phone's More sheet. */
export function PhoneControls() {
  const seed = useDemoStore((s) => s.seed);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const { setViewer } = demoStore.getState();
  return (
    <section aria-label="Phone controls" className="flex flex-col gap-3">
      <label className="flex items-center gap-2 whitespace-nowrap text-meta font-semibold">
        Viewing as
        <select
          value={viewerId}
          onChange={(e) => setViewer(e.target.value)}
          className="min-h-tap rounded-md border-[1.5px] border-line-strong bg-surface px-3 text-meta font-semibold text-ink"
        >
          <WorkerOptions workers={seed.workers} currentId={viewerId} />
        </select>
      </label>
      <RaceControl buttonClassName={small} />
    </section>
  );
}
