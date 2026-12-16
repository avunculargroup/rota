"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { alsoOn, bannerNow, feedFor, myShifts, notShownFor, similarShifts, suggestedBreak, unavailabilityFor } from "@/domain/selectors";
import { useDemoStore, worldOf } from "@/store/useDemoStore";
import { useStory, useStoryHolds, useStoryTarget } from "../demo/useStory";
import { cn } from "../ui/cn";
import { AvailabilitySheet } from "./AvailabilitySheet";
import { Banner } from "./Banner";
import { CancelSheet } from "./CancelSheet";
import { DeclineSheet } from "./DeclineSheet";
import { Feed } from "./Feed";
import { MyShifts } from "./MyShifts";
import { OfferDetail } from "./OfferDetail";
import { PhoneScreenContext } from "./Sheet";
import { UndoToast } from "./UndoToast";

type Tab = "open" | "mine";
const TABS: { id: Tab; label: string }[] = [
  { id: "open", label: "Open shifts" },
  { id: "mine", label: "My shifts" },
];

/** How long Accept shows its pending state, like a request on a slow connection. */
export const PENDING_MS = 700;

/**
 * The worker's phone, showing whoever the viewer is. From 1024 px up it's a 390 × 844 frame
 * with its own scroll; below that it is the page, so the browser scrolls it natively.
 */
export function Phone() {
  const seed = useDemoStore((s) => s.seed);
  const events = useDemoStore((s) => s.events);
  const now = useDemoStore((s) => s.now);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const undo = useDemoStore((s) => s.undo);
  const banner = useDemoStore((s) => s.banner);
  const accept = useDemoStore((s) => s.accept);
  const decline = useDemoStore((s) => s.decline);
  const markSeen = useDemoStore((s) => s.markSeen);
  const markUnavailable = useDemoStore((s) => s.markUnavailable);
  const undoAccept = useDemoStore((s) => s.undoAccept);
  const cancelMyShift = useDemoStore((s) => s.cancelMyShift);
  const dismissBanner = useDemoStore((s) => s.dismissBanner);

  const [screen, setScreen] = useState<HTMLElement | null>(null);
  const [tab, setTab] = useState<Tab>("open");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [declineId, setDeclineId] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [availabilityOpen, setAvailabilityOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const world = useMemo(() => worldOf({ seed, events, now }), [seed, events, now]);
  const viewer = seed.workers.find((w) => w.id === viewerId)!;
  const name = `${viewer.firstName} ${viewer.lastInitial}.`;
  const days = useMemo(() => feedFor(world, viewerId), [world, viewerId]);
  const mine = useMemo(() => myShifts(world, viewerId), [world, viewerId]);
  const notShown = useMemo(() => notShownFor(world, viewerId), [world, viewerId]);
  const items = days.flatMap((d) => d.items);
  const detail = items.find((i) => i.shift.id === detailId && (i.offerStatus === "sent" || i.offerStatus === "seen")) ?? null;
  const declining = items.find((i) => i.shift.id === declineId) ?? null;
  const cancelling = mine.find((m) => m.shift.id === cancelId) ?? null;
  // The banner counts down as the offers it announced are taken or turned down.
  const liveBanner = useMemo(() => (banner ? bannerNow(world, viewerId, banner.shiftIds) : null), [banner, world, viewerId]);
  const storyTargetId = useStoryTarget("accept");
  const held = useStoryHolds();
  const story = useStory();

  // A shift that lands in My shifts while Open shifts is showing gets a "1 new" on the tab, so it doesn't just vanish.
  const [newMine, setNewMine] = useState(0);
  const mineCount = useRef(mine.length);
  const showTab = (t: Tab) => {
    setTab(t);
    if (t === "mine") setNewMine(0);
  };

  // A new viewer starts on a clean phone.
  useEffect(() => {
    mineCount.current = mine.length;
    setNewMine(0);
    if (pendingTimer.current) clearTimeout(pendingTimer.current);
    setPendingId(null);
    setDetailId(null);
    setDeclineId(null);
    setCancelId(null);
    setAvailabilityOpen(false);
    setTab("open");
    // Only on a new viewer: mine.length is read here as the starting count.
  }, [viewerId]);
  useEffect(() => {
    const by = mine.length - mineCount.current;
    mineCount.current = mine.length;
    if (by > 0 && tab !== "mine") setNewMine((n) => n + by);
    else if (by < 0) setNewMine((n) => Math.max(0, n + by));
    // Counted only when the count moves, not when the tab changes.
  }, [mine.length]);
  useEffect(() => () => void (pendingTimer.current && clearTimeout(pendingTimer.current)), []);

  const open = (shiftId: string) => {
    markSeen(shiftId);
    setDetailId(shiftId);
  };
  const startDecline = (shiftId: string) => {
    if (held(shiftId)) return;
    setDetailId(null);
    setDeclineId(shiftId);
  };
  // Pending, then confirmed (undo toast) or lost (the card turns to "Just filled").
  const startAccept = (shiftId: string) => {
    if (pendingId || held(shiftId)) return;
    setDetailId(null);
    setPendingId(shiftId);
    pendingTimer.current = setTimeout(() => {
      pendingTimer.current = null;
      accept(shiftId);
      setPendingId(null);
    }, PENDING_MS);
  };

  return (
    <section
      aria-label={`${name}'s phone`}
      className="relative w-full bg-bg max-lg:min-h-dvh lg:h-[min(844px,calc(100dvh-2rem))] lg:max-w-[390px] lg:shrink-0 lg:overflow-hidden lg:rounded-lg lg:border lg:border-line"
    >
      <PhoneScreenContext.Provider value={screen}>
        <div ref={setScreen} className="flex flex-col lg:absolute lg:inset-0">
          <header data-phone-header className="flex flex-col gap-3 border-t border-b border-line bg-surface px-4 pt-4 pb-3 max-lg:sticky max-lg:top-0 max-lg:z-10 lg:border-t-0 lg:pt-6">
            <div className="flex items-baseline justify-between">
              <h2 className="text-page-title">{tab === "open" ? "Open shifts" : "My shifts"}</h2>
              <span className="text-meta text-muted">{name}</span>
            </div>
            <div role="tablist" aria-label="Shifts" className="grid grid-cols-2 gap-1 rounded-pill bg-surface-sunk p-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-selected={tab === t.id}
                  aria-controls="phone-panel"
                  tabIndex={tab === t.id ? 0 : -1}
                  onClick={() => showTab(t.id)}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                    const next: Tab = tab === "open" ? "mine" : "open";
                    showTab(next);
                    document.getElementById(`tab-${next}`)?.focus();
                  }}
                  className={cn(
                    "min-h-tap cursor-pointer rounded-pill text-[15px] font-semibold",
                    tab === t.id ? "bg-surface text-ink" : "text-muted",
                  )}
                >
                  {t.label}
                  {t.id === "mine" && newMine > 0 && (
                    <span data-testid="mine-new" className="ml-1.5 rounded-pill bg-ink px-2 py-0.5 text-label text-surface">
                      <span className="sr-only">, </span>
                      {newMine} new
                    </span>
                  )}
                </button>
              ))}
            </div>
          </header>

          {tab === "open" && <Banner banner={liveBanner} onDismiss={dismissBanner} />}

          <div
            id="phone-panel"
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
            className="px-4 pt-4 pb-[calc(6rem+var(--story-h,0px))] lg:flex-1 lg:overflow-y-auto lg:pb-24"
          >
            {tab === "open" ? (
              <Feed
                key={viewerId}
                days={days}
                now={now}
                pendingId={pendingId}
                storyTargetId={storyTargetId}
                held={held}
                revealArrivals={story.started}
                similarFor={(id) => similarShifts(world, viewerId, id)}
                notShown={notShown}
                onOpen={open}
                onAccept={startAccept}
                onDecline={startDecline}
                onAvailability={() => setAvailabilityOpen(true)}
              />
            ) : (
              <MyShifts shifts={mine} now={now} onCancel={setCancelId} />
            )}
          </div>

          {/* Keyed by viewer, so switching phones doesn't carry one worker's toast onto another's. */}
          <UndoToast
            key={viewerId}
            undo={undo?.workerId === viewerId ? undo : null}
            events={events}
            canUndo={!story.started}
            onUndo={undoAccept}
          />

          <OfferDetail
            item={detail}
            now={now}
            breakLine={detail ? suggestedBreak(detail.shift) : null}
            alsoOn={detail ? alsoOn(world, detail.shift.id, viewerId) : []}
            storyTarget={detail?.shift.id === storyTargetId}
            held={detail ? held(detail.shift.id) : false}
            onClose={() => setDetailId(null)}
            onAccept={() => detail && startAccept(detail.shift.id)}
            onDecline={() => detail && startDecline(detail.shift.id)}
          />
          <DeclineSheet
            key={declineId ?? "none"}
            shift={declining?.shift ?? null}
            site={declining?.site ?? null}
            onClose={() => setDeclineId(null)}
            onDecline={(reason, mark) => {
              if (!declining) return;
              decline(declining.shift.id, reason);
              if (mark) markUnavailable(declining.shift.start, declining.shift.end);
              setDeclineId(null);
            }}
          />
          <CancelSheet
            key={cancelId ?? "none-cancel"}
            shift={cancelling?.shift ?? null}
            site={cancelling?.site ?? null}
            onClose={() => setCancelId(null)}
            onCancel={(reason) => {
              if (cancelling) cancelMyShift(cancelling.shift.id, reason);
              setCancelId(null);
            }}
          />
          <AvailabilitySheet
            open={availabilityOpen}
            windows={unavailabilityFor(world, viewerId)}
            onClose={() => setAvailabilityOpen(false)}
          />
        </div>
      </PhoneScreenContext.Provider>
    </section>
  );
}
