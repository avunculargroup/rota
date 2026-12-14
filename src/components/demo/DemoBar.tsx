"use client";

import { useId } from "react";
import { formatClock } from "@/domain/clock";
import { AT_RISK_HOURS } from "@/domain/lifecycle";
import { SCENARIO } from "@/domain/scenario";
import { demoStore, useDemoStore } from "@/store/useDemoStore";
import { Button } from "@/components/ui/Button";
import { ChevronRightIcon } from "@/components/ui/icons";
import { useStory } from "./useStory";

const small = "min-h-tap px-4 text-meta";

/**
 * The top bar from 1024 px up: the one clock and Skip ahead beside it, then the sick-call story.
 * Before it starts, a short intro and one thing to press; at a wait, the hint replaces the controls.
 * Board and phone controls sit above their own panes (PaneControls). Phones get MobileDemo.
 */
export function DemoBar() {
  const now = useDemoStore((s) => s.now);
  const story = useStory();
  const skipHelpId = useId();
  const { advanceClock } = demoStore.getState();

  return (
    <section aria-label="Demo controls" className="rounded-lg border border-line bg-surface p-4 max-lg:hidden">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-3">
          <p className="whitespace-nowrap text-card-stat font-semibold" data-testid="demo-clock">
            {formatClock(now)}
          </p>
          <span className="whitespace-nowrap text-label uppercase text-muted">Sample data</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-meta font-semibold">Skip ahead</span>
          <Button className={small} disabled={story.started} aria-describedby={skipHelpId} onClick={() => advanceClock(15)}>
            15 min
          </Button>
          <Button className={small} disabled={story.started} aria-describedby={skipHelpId} onClick={() => advanceClock(60)}>
            1 hour
          </Button>
          <span id={skipHelpId} className="text-meta text-muted">
            {story.started
              ? "Off while the story plays, so the clock follows the story."
              : `A shift still unfilled ${AT_RISK_HOURS} hours before it starts goes to At risk.`}
          </span>
        </div>
      </div>

      <div className="mt-3 border-t border-line pt-3">
        {story.stepNo === 0 ? <Intro /> : <Story />}
      </div>
    </section>
  );
}

/** Before the story: who you are and one filled button. */
function Intro() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <p className="max-w-[60ch] text-body">
        You&rsquo;re the manager. At 6 am Mei calls in sick. Play the story to watch Rota fill her shift; you&rsquo;ll
        take a turn on Priya&rsquo;s phone.
      </p>
      <Button variant="primary" className="whitespace-nowrap px-5" onClick={() => demoStore.getState().play()}>
        Play the 6 am sick call
      </Button>
    </div>
  );
}

function Story() {
  const story = useStory();
  const scenario = useDemoStore((s) => s.scenario);
  const seed = useDemoStore((s) => s.seed);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const { play, pause, step, reset, setViewer } = demoStore.getState();
  const stepViewer = story.step?.viewer ? seed.workers.find((w) => w.id === story.step!.viewer) : undefined;
  const showPhone = stepViewer && stepViewer.id !== viewerId && (story.waiting || story.done) && (
    <Button variant={story.done ? "primary" : "secondary"} className={small} onClick={() => setViewer(stepViewer.id)}>
      Show {stepViewer.firstName}&rsquo;s phone
    </Button>
  );
  const startOver = (
    <Button variant="quiet" className={small} onClick={reset}>
      Start over
    </Button>
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <p aria-live="polite" className="min-w-0 flex-1 basis-[28rem] text-meta text-ink" data-testid="demo-caption">
        <span className="font-semibold">
          Step {story.stepNo} of {SCENARIO.length}
          {story.waiting ? " · waiting for you" : ""}:
        </span>{" "}
        {story.caption}
      </p>

      <div id="demo-controls" className="flex flex-wrap items-center gap-2">
        {story.waiting ? (
          <>
            <p data-testid="story-hint" className="flex items-center gap-1.5 rounded-pill bg-accent-soft py-2.5 pr-4 pl-3 text-meta font-semibold text-accent">
              <ChevronRightIcon size={16} className="shrink-0" />
              {story.hint}
            </p>
            {showPhone}
          </>
        ) : story.done ? (
          <>
            {showPhone}
            <Button
              variant={showPhone ? "secondary" : "primary"}
              className={small}
              onClick={() => {
                reset();
                play();
              }}
            >
              Play again
            </Button>
          </>
        ) : (
          <>
            {scenario.playing ? (
              <Button variant="ink" className={small} onClick={pause}>Pause</Button>
            ) : (
              <Button variant="ink" className={small} onClick={play}>Play</Button>
            )}
            <Button className={small} onClick={step}>Next</Button>
          </>
        )}
        {startOver}
      </div>
    </div>
  );
}
