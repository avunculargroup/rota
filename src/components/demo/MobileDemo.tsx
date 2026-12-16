"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cardChange, changed, type CardChange } from "@/domain/changes";
import { formatClock, formatDuration, formatTime, formatTimeRange, weekdayName } from "@/domain/clock";
import { holdMs, SCENARIO } from "@/domain/scenario";
import { boardColumns, type BoardCard } from "@/domain/selectors";
import { demoStore, useDemoStore, worldOf } from "@/store/useDemoStore";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { StatusBadge, type BoardStatus } from "@/components/ui/StatusBadge";
import { Sheet, SheetClose, SheetDescription, SheetTitle } from "@/components/worker/Sheet";
import { RaceControl } from "./RaceControl";
import { useStory } from "./useStory";
import { WorkerOptions } from "./WorkerOptions";

const PHONE_QUERY = "(max-width: 1023.98px)";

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
      {started ? (
        // While the story plays, the intro shrinks to one line so the phone's feed sits near the top.
        <section
          aria-label="About this demo"
          className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface py-2 pr-2 pl-4"
        >
          <p className="text-meta">
            <span className="text-label uppercase text-muted">Sample data</span> ·{" "}
            {viewer.firstName} {viewer.lastInitial}.&rsquo;s phone
          </p>
          <Button className="px-5" aria-haspopup="dialog" onClick={() => setMoreOpen(true)}>
            More
          </Button>
        </section>
      ) : (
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
            <Button variant="primary" className="flex-1 whitespace-nowrap px-4" onClick={() => demoStore.getState().play()}>
              Play the 6 am sick call
            </Button>
            <Button className="px-5" aria-haspopup="dialog" onClick={() => setMoreOpen(true)}>
              More
            </Button>
          </div>
          <p data-testid="board-note" className="mt-3 text-meta text-muted">
            The manager&rsquo;s board is on the desktop view.
          </p>
        </section>
      )}
      {started && <StoryBar />}
      <MoreSheet open={moreOpen} onOpenChange={setMoreOpen} />
    </div>
  );
}

const STATS = [
  { key: "offered", word: "offered" },
  { key: "seen", word: "seen" },
  { key: "declined", word: "said no" },
] as const;

/** One number on the manager's card; when it went up at this step it's tinted and says by how much. */
function Stat({ n, word, up }: { n: number; word: string; up: number }) {
  return (
    <li
      data-changed={up > 0 ? "" : undefined}
      className={cn("inline-flex h-7 items-center gap-1 rounded-sm px-2 text-meta", up > 0 ? "bg-accent-soft font-semibold text-ink" : "bg-surface-sunk text-ink")}
    >
      {n} {word}
      {up > 0 && (
        <>
          <span aria-hidden="true" className="text-accent">
            +{up}
          </span>
          <span className="sr-only">, {up} more than before</span>
        </>
      )}
    </li>
  );
}

/**
 * The story's shift as Mei's manager sees it, so the steps that happen off Priya's phone still show
 * something: the card flashes when it changes, and the numbers that moved at this step say by how much.
 */
function ManagerSees({ shiftId, stepNo }: { shiftId: string; stepNo: number }) {
  const seed = useDemoStore((s) => s.seed);
  const events = useDemoStore((s) => s.events);
  const now = useDemoStore((s) => s.now);
  const card = useMemo(() => {
    const b = boardColumns(worldOf({ seed, events, now }));
    return [...b.at_risk, ...b.open, ...b.offered, ...b.filled].find((c) => c.shift.id === shiftId) ?? null;
  }, [seed, events, now, shiftId]);

  // Compare with the last look each time the story moves; a step that leaves the card alone marks nothing.
  const sig = card ? [card.shift.id, card.status, card.offered, card.seen, card.declined, card.widened, card.filledBy?.name ?? ""].join("|") : "";
  const last = useRef<BoardCard | null>(null);
  const [change, setChange] = useState<{ sig: string; c: CardChange } | null>(null);
  useEffect(() => {
    if (!card) return;
    const c = cardChange(last.current, card);
    last.current = card;
    setChange(changed(c) ? { sig, c } : null);
    // The card is read when its signature or the step changes, and not on every new object.
  }, [sig, stepNo]);

  if (!card) return null;
  const c = change?.c;
  const when = `${weekdayName(card.shift.start).slice(0, 3)} ${formatTimeRange(card.shift.start, card.shift.end)}`;
  return (
    <div
      key={change?.sig ?? "same"}
      data-testid="manager-sees"
      className={cn("mt-2 rounded-md border border-line bg-surface px-3 py-2", change && "motion-safe:animate-[card-flash_2.4s_ease-out]")}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-meta">
          <span className="font-semibold">The manager sees</span> {card.site.name} · {when}
        </p>
        <span className={cn("shrink-0 rounded-sm", c?.status && "story-focus")}>
          <StatusBadge status={card.status as BoardStatus} />
        </span>
      </div>
      {card.filledBy ? (
        <p className="mt-1 text-meta font-semibold">
          Filled by {card.filledBy.name} in {formatDuration(card.filledBy.minutesToFill)}
        </p>
      ) : card.offered === 0 ? (
        <p className="mt-1 text-meta">Checking who can take it</p>
      ) : (
        <ul aria-label="Offer numbers" className="mt-1.5 flex flex-wrap gap-1.5">
          {STATS.map((st) => (
            <Stat key={st.key} n={card[st.key]} word={st.word} up={c && !c.fresh ? c[st.key] : 0} />
          ))}
          {card.widened && <li className="inline-flex h-7 items-center rounded-sm bg-surface-sunk px-2 text-meta text-ink">On the marketplace</li>}
        </ul>
      )}
    </div>
  );
}

/**
 * The sick call's current caption, pinned to the bottom of the screen, with what the manager sees.
 * Back, Pause and Next while it plays; at a wait, a hint instead (the button it names is highlighted
 * and scrolled clear of the bar).
 */
function StoryBar() {
  const now = useDemoStore((s) => s.now);
  const scenario = useDemoStore((s) => s.scenario);
  const seed = useDemoStore((s) => s.seed);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const story = useStory();
  const ref = useRef<HTMLElement>(null);
  const { play, pause, step, back, reset, setViewer } = demoStore.getState();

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

  const stepViewer = story.step?.viewer ? seed.workers.find((w) => w.id === story.step!.viewer) : undefined;
  const showPhone = stepViewer && stepViewer.id !== viewerId && (story.waiting || story.done) && (
    <Button variant={story.done ? "ink" : "secondary"} className="flex-1 px-4" onClick={() => setViewer(stepViewer.id)}>
      Show {stepViewer.firstName}&rsquo;s phone
    </Button>
  );
  const holding = scenario.playing && !story.waiting && !story.done;

  return (
    <section
      ref={ref}
      aria-label="Sick call story"
      className="fixed inset-x-0 bottom-0 z-[15] border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-sheet"
    >
      <p className="text-label uppercase text-muted">
        {formatTime(now)} · Step {Math.max(story.stepNo, 1)} of {SCENARIO.length}
        {story.waiting ? " · waiting for you" : ""}
      </p>
      <p aria-live="polite" data-testid="story-caption" className="mt-1 text-body">
        {story.caption ?? SCENARIO[0]!.phone?.say ?? SCENARIO[0]!.say}
      </p>
      {story.summary && (
        <p data-testid="story-summary" className="mt-1 text-meta">
          {story.summary}
        </p>
      )}
      {story.focus && <ManagerSees shiftId={story.focus} stepNo={story.stepNo} />}
      {holding && (
        <div aria-hidden="true" className="mt-2 h-1 overflow-hidden rounded-pill bg-surface-sunk">
          <div
            key={`${story.stepNo}-${story.caption}`}
            className="story-hold h-full bg-accent"
            style={{ animationDuration: `${holdMs(story.caption)}ms` }}
          />
        </div>
      )}
      {story.waiting ? (
        <div className="mt-3 flex items-center gap-2">
          {showPhone || (
            <p data-testid="story-hint" className="text-meta font-semibold text-accent">
              Tap the highlighted button to carry on.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-3 flex gap-2">
          {story.done ? (
            <>
              {showPhone}
              <Button
                className="flex-1 px-4"
                onClick={() => {
                  reset();
                  play();
                  requestAnimationFrame(() => document.getElementById("story-next-phone")?.focus());
                }}
              >
                Play again
              </Button>
            </>
          ) : (
            <>
              <Button variant="quiet" className="px-3" onClick={back}>
                Back
              </Button>
              {scenario.playing ? (
                <Button className="flex-1 px-4" onClick={pause}>
                  Pause
                </Button>
              ) : (
                <Button className="flex-1 px-4" onClick={play}>
                  Play
                </Button>
              )}
              <Button id="story-next-phone" variant="ink" className="flex-1 px-4" onClick={step}>
                Next
              </Button>
            </>
          )}
        </div>
      )}
    </section>
  );
}

/** The phone's other controls, each with a plain label and a line on what it does. Clock controls are desktop-only: their effect shows on the board. */
function MoreSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const seed = useDemoStore((s) => s.seed);
  const now = useDemoStore((s) => s.now);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const { reset, setViewer } = demoStore.getState();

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
          <WorkerOptions workers={seed.workers} currentId={viewerId} />
        </select>
      </div>

      <RaceControl className={row} buttonClassName="w-full" />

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
