"use client";

import { useMemo, useState } from "react";
import { formatClock } from "@/domain/clock";
import { SCENARIO } from "@/domain/scenario";
import { feedFor } from "@/domain/selectors";
import { demoStore, useDemoStore, worldOf } from "@/store/useDemoStore";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { ChevronDownIcon } from "@/components/ui/icons";

const small = "min-h-tap px-4 text-meta";

/** Presenter controls: the clock, the sick-call script, the race, reset and whose phone is shown. */
export function DemoBar() {
  const seed = useDemoStore((s) => s.seed);
  const events = useDemoStore((s) => s.events);
  const now = useDemoStore((s) => s.now);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const scenario = useDemoStore((s) => s.scenario);
  const [open, setOpen] = useState(false); // below 1024 px the controls fold away
  const { advanceClock, play, pause, step, reset, setViewer, simulateOtherAccept } = demoStore.getState();

  // The race: someone else takes the first live offer on the viewer's phone.
  const raceShift = useMemo(() => {
    const items = feedFor(worldOf({ seed, events, now }), viewerId).flatMap((d) => d.items);
    return items.find((i) => i.offerStatus === "sent" || i.offerStatus === "seen")?.shift.id ?? null;
  }, [seed, events, now, viewerId]);

  const shown = Math.min(scenario.next, SCENARIO.length);
  const current = scenario.done
    ? SCENARIO[SCENARIO.length - 1]
    : scenario.waiting
      ? SCENARIO[scenario.next]
      : scenario.next > 0
        ? SCENARIO[scenario.next - 1]
        : null;

  return (
    <section aria-label="Demo controls" className="rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex w-full items-center gap-2 lg:w-auto">
          <p className="whitespace-nowrap text-card-stat font-semibold" data-testid="demo-clock">
            {formatClock(now)}
          </p>
          <span className="ml-auto whitespace-nowrap text-label uppercase text-muted lg:ml-3">Sample data</span>
          <Button
            variant="quiet"
            className={cn(small, "lg:hidden")}
            aria-expanded={open}
            aria-controls="demo-controls"
            onClick={() => setOpen((o) => !o)}
          >
            Controls
            <ChevronDownIcon size={16} className={cn("transition-transform", open && "rotate-180")} />
          </Button>
        </div>

        <div id="demo-controls" className={cn("flex flex-wrap items-center gap-x-6 gap-y-3", !open && "max-lg:hidden")}>
          <div className="flex items-center gap-2">
            <Button className={small} onClick={() => advanceClock(15)}>+15 min</Button>
            <Button className={small} onClick={() => advanceClock(60)}>+1 h</Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {scenario.playing ? (
              <Button variant="ink" className={small} onClick={pause}>Pause</Button>
            ) : (
              <Button variant="ink" className={small} onClick={play} disabled={scenario.done}>
                {scenario.next === 0 ? "Play sick call" : "Resume"}
              </Button>
            )}
            <Button className={small} onClick={step} disabled={scenario.done}>Step</Button>
            <Button
              className={small}
              onClick={() => raceShift && simulateOtherAccept(raceShift)}
              disabled={!raceShift}
            >
              Someone else accepts
            </Button>
            <Button variant="quiet" className={small} onClick={reset}>Reset</Button>
          </div>

          <label className="flex items-center gap-2 text-meta text-muted">
            Phone
            <select
              value={viewerId}
              onChange={(e) => setViewer(e.target.value)}
              className="min-h-tap rounded-md border-[1.5px] border-line-strong bg-surface px-3 text-meta font-semibold text-ink"
            >
              {seed.workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.firstName} {w.lastInitial}.{w.pool === "marketplace" ? " (marketplace)" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div aria-live="polite">
        {current && (
          <p className="mt-3 border-t border-line pt-3 text-meta text-ink" data-testid="demo-caption">
            <span className="font-semibold">
              Step {scenario.waiting ? scenario.next + 1 : shown} of {SCENARIO.length}
              {scenario.waiting ? " · waiting for you" : ""}:
            </span>{" "}
            {current.say}
          </p>
        )}
      </div>
    </section>
  );
}
