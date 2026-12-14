"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatClock, formatTime } from "@/domain/clock";
import { SCENARIO } from "@/domain/scenario";
import { feedFor } from "@/domain/selectors";
import { demoStore, useDemoStore, worldOf } from "@/store/useDemoStore";
import { Button } from "@/components/ui/Button";
import { Sheet, SheetClose, SheetDescription, SheetTitle } from "@/components/worker/Sheet";

const PHONE_QUERY = "(max-width: 1023.98px)";
const NOOR = "w-noor";

/**
 * Below 1024 px: who you are and one thing to press, a story bar pinned to the bottom
 * while the sick call plays, and everything else in a "More" sheet.
 */
export function MobileDemo() {
  const [moreOpen, setMoreOpen] = useState(false);
  const seed = useDemoStore((s) => s.seed);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const scenario = useDemoStore((s) => s.scenario);
  const started = scenario.next > 0 || scenario.playing;
  const viewer = seed.workers.find((w) => w.id === viewerId)!;

  // On a phone there's no board, so the manager's board steps play by themselves.
  useEffect(() => {
    const mq = window.matchMedia(PHONE_QUERY);
    const sync = () => demoStore.getState().setScenarioOnPhone(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return (
    <div className="lg:hidden">
      <section aria-label="About this demo" className="rounded-lg border border-line bg-surface p-4">
        <p className="text-label uppercase text-muted">Sample data</p>
        <p className="mt-1 text-body">
          {viewerId === "w-priya" ? (
            <>You&rsquo;re Priya, a care worker. When someone calls in sick, open shifts come to your phone.</>
          ) : (
            <>
              You&rsquo;re looking at {viewer.firstName} {viewer.lastInitial}.&rsquo;s phone.
            </>
          )}
        </p>
        <div className="mt-4 flex flex-col gap-2 min-[360px]:flex-row">
          {!started && (
            <Button variant="primary" className="flex-1 whitespace-nowrap px-4" onClick={() => demoStore.getState().play()}>
              Play the 6 am sick call
            </Button>
          )}
          <Button className="px-5" aria-haspopup="dialog" onClick={() => setMoreOpen(true)}>
            More
          </Button>
        </div>
        <p data-testid="board-note" className="mt-3 text-meta text-muted">
          The manager&rsquo;s board is on the desktop view.
        </p>
      </section>
      {started && <StoryBar />}
      <MoreSheet open={moreOpen} onOpenChange={setMoreOpen} />
    </div>
  );
}

/** The sick call's current caption with Pause and Next, pinned to the bottom of the screen. */
function StoryBar() {
  const now = useDemoStore((s) => s.now);
  const scenario = useDemoStore((s) => s.scenario);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const ref = useRef<HTMLElement>(null);
  const { play, pause, step, reset, setViewer } = demoStore.getState();

  // Let the feed and the undo toast make room for the bar.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty("--story-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--story-h");
    };
  }, []);

  const index = scenario.done ? SCENARIO.length - 1 : scenario.waiting ? scenario.next : Math.max(0, scenario.next - 1);
  const current = SCENARIO[index]!;
  const say = current.phone?.say ?? current.say;
  const stepNo = index + 1;

  return (
    <section
      ref={ref}
      aria-label="Sick call story"
      className="fixed inset-x-0 bottom-0 z-[15] border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-sheet"
    >
      <p className="text-label uppercase text-muted">
        {formatTime(now)} · Step {stepNo} of {SCENARIO.length}
        {scenario.waiting ? " · waiting for you" : ""}
      </p>
      <p aria-live="polite" data-testid="story-caption" className="mt-1 text-body">
        {say}
      </p>
      <div className="mt-3 flex gap-2">
        {scenario.done ? (
          <>
            {viewerId !== NOOR && (
              <Button variant="ink" className="flex-1 px-4" onClick={() => setViewer(NOOR)}>
                Switch to Noor&rsquo;s phone
              </Button>
            )}
            <Button className="flex-1 px-4" onClick={reset}>
              Start over
            </Button>
          </>
        ) : (
          <>
            {scenario.playing ? (
              <Button className="flex-1 px-4" onClick={pause}>
                Pause
              </Button>
            ) : (
              <Button className="flex-1 px-4" onClick={play}>
                Play
              </Button>
            )}
            <Button variant="ink" className="flex-1 px-4" onClick={step}>
              Next
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

/** The presenter's other controls, each with a plain label and a line on what it does. */
function MoreSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const seed = useDemoStore((s) => s.seed);
  const events = useDemoStore((s) => s.events);
  const now = useDemoStore((s) => s.now);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const { advanceClock, reset, setViewer, simulateOtherAccept } = demoStore.getState();

  const raceShift = useMemo(() => {
    const items = feedFor(worldOf({ seed, events, now }), viewerId).flatMap((d) => d.items);
    return items.find((i) => i.offerStatus === "sent" || i.offerStatus === "seen")?.shift.id ?? null;
  }, [seed, events, now, viewerId]);

  const row = "border-t border-line py-4";
  const help = "mt-1 text-meta text-muted";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTitle className="text-page-title">Demo options</SheetTitle>
      <SheetDescription className="mt-1 mb-4 text-meta text-muted">It&rsquo;s {formatClock(now)} in the demo.</SheetDescription>

      <div className={row}>
        <label htmlFor="more-viewer" className="text-body font-semibold">Viewing as</label>
        <p className={help}>Whose phone you&rsquo;re looking at.</p>
        <select
          id="more-viewer"
          value={viewerId}
          onChange={(e) => setViewer(e.target.value)}
          className="mt-2 min-h-tap w-full rounded-md border-[1.5px] border-line-strong bg-surface px-3 text-body font-semibold text-ink"
        >
          {seed.workers.map((w) => (
            <option key={w.id} value={w.id}>
              {w.firstName} {w.lastInitial}.{w.pool === "marketplace" ? " (marketplace)" : ""}
            </option>
          ))}
        </select>
      </div>

      <div className={row}>
        <p className="text-body font-semibold">Skip ahead</p>
        <p className={help}>Move the demo clock forward, so shifts get closer to starting.</p>
        <div className="mt-2 flex gap-2">
          <Button className="flex-1 px-4" onClick={() => advanceClock(15)}>15 min</Button>
          <Button className="flex-1 px-4" onClick={() => advanceClock(60)}>1 hour</Button>
        </div>
      </div>

      <div className={row}>
        <Button block disabled={!raceShift} onClick={() => raceShift && simulateOtherAccept(raceShift)}>
          Someone else takes a shift first
        </Button>
        <p className={help}>Another worker accepts your first open offer, so you can see a shift you missed.</p>
      </div>

      <div className={`${row} flex items-center justify-between gap-3`}>
        <Button
          variant="quiet"
          onClick={() => {
            reset();
            onOpenChange(false);
          }}
        >
          Start over
        </Button>
        <SheetClose asChild>
          <Button variant="ink">Done</Button>
        </SheetClose>
      </div>
    </Sheet>
  );
}
