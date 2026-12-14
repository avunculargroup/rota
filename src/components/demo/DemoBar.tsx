"use client";

import { formatClock } from "@/domain/clock";
import { SCENARIO } from "@/domain/scenario";
import { demoStore, useDemoStore } from "@/store/useDemoStore";
import { Button } from "@/components/ui/Button";

const small = "min-h-tap px-4 text-meta";

/**
 * The story controls from 1024 px up: the clock, the sick-call script and reset.
 * Board and phone controls sit above their own panes (PaneControls). Phones get MobileDemo.
 */
export function DemoBar() {
  const now = useDemoStore((s) => s.now);
  const scenario = useDemoStore((s) => s.scenario);
  const { play, pause, step, reset } = demoStore.getState();

  const shown = Math.min(scenario.next, SCENARIO.length);
  const current = scenario.done
    ? SCENARIO[SCENARIO.length - 1]
    : scenario.waiting
      ? SCENARIO[scenario.next]
      : scenario.next > 0
        ? SCENARIO[scenario.next - 1]
        : null;

  return (
    <section aria-label="Demo controls" className="rounded-lg border border-line bg-surface p-4 max-lg:hidden">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <p className="whitespace-nowrap text-card-stat font-semibold" data-testid="demo-clock">
            {formatClock(now)}
          </p>
          <span className="ml-3 whitespace-nowrap text-label uppercase text-muted">Sample data</span>
        </div>

        <div id="demo-controls" className="flex flex-wrap items-center gap-2">
          {scenario.playing ? (
            <Button variant="ink" className={small} onClick={pause}>Pause</Button>
          ) : (
            <Button variant="ink" className={small} onClick={play} disabled={scenario.done}>
              {scenario.next === 0 ? "Play sick call" : "Resume"}
            </Button>
          )}
          <Button className={small} onClick={step} disabled={scenario.done}>Step</Button>
          <Button variant="quiet" className={small} onClick={reset}>Reset</Button>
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
