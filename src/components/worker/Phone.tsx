"use client";
import { useMemo, useState } from "react";
import { alsoOn, feedFor, myShifts, suggestedBreak } from "@/domain/selectors";
import { useDemoStore, worldOf } from "@/store/useDemoStore";
import { cn } from "../ui/cn";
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

/** The worker's phone: a 390 × 844 frame showing whoever the viewer is. */
export function Phone() {
  const seed = useDemoStore((s) => s.seed);
  const events = useDemoStore((s) => s.events);
  const now = useDemoStore((s) => s.now);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const undo = useDemoStore((s) => s.undo);
  const accept = useDemoStore((s) => s.accept);
  const decline = useDemoStore((s) => s.decline);
  const markSeen = useDemoStore((s) => s.markSeen);
  const markUnavailable = useDemoStore((s) => s.markUnavailable);
  const undoAccept = useDemoStore((s) => s.undoAccept);

  const [screen, setScreen] = useState<HTMLElement | null>(null);
  const [tab, setTab] = useState<Tab>("open");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [declineId, setDeclineId] = useState<string | null>(null);

  const world = useMemo(() => worldOf({ seed, events, now }), [seed, events, now]);
  const viewer = seed.workers.find((w) => w.id === viewerId)!;
  const name = `${viewer.firstName} ${viewer.lastInitial}.`;
  const days = useMemo(() => feedFor(world, viewerId), [world, viewerId]);
  const mine = useMemo(() => myShifts(world, viewerId), [world, viewerId]);
  const items = days.flatMap((d) => d.items);
  const detail = items.find((i) => i.shift.id === detailId) ?? null;
  const declining = items.find((i) => i.shift.id === declineId) ?? null;

  const open = (shiftId: string) => {
    markSeen(shiftId);
    setDetailId(shiftId);
  };
  const startDecline = (shiftId: string) => {
    setDetailId(null);
    setDeclineId(shiftId);
  };

  return (
    <section
      aria-label={`${name}'s phone`}
      className="relative h-[844px] w-[390px] shrink-0 overflow-hidden rounded-lg border border-line bg-bg"
    >
      <PhoneScreenContext.Provider value={screen}>
        <div ref={setScreen} className="absolute inset-0 flex flex-col">
          <header className="flex flex-col gap-3 border-b border-line bg-surface px-4 pt-6 pb-3">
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
                  onClick={() => setTab(t.id)}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                    const next: Tab = tab === "open" ? "mine" : "open";
                    setTab(next);
                    document.getElementById(`tab-${next}`)?.focus();
                  }}
                  className={cn(
                    "min-h-tap cursor-pointer rounded-pill text-[15px] font-semibold",
                    tab === t.id ? "bg-surface text-ink" : "text-muted",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </header>

          <div
            id="phone-panel"
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
            className="flex-1 overflow-y-auto px-4 pt-4 pb-24"
          >
            {tab === "open" ? (
              <Feed days={days} now={now} onOpen={open} onAccept={(id) => accept(id)} onDecline={startDecline} />
            ) : (
              <MyShifts shifts={mine} now={now} />
            )}
          </div>

          <UndoToast undo={undo} events={events} onUndo={undoAccept} />

          <OfferDetail
            item={detail}
            now={now}
            breakLine={detail ? suggestedBreak(detail.shift) : null}
            alsoOn={detail ? alsoOn(world, detail.shift.id, viewerId) : []}
            onClose={() => setDetailId(null)}
            onAccept={() => {
              if (!detail) return;
              setDetailId(null);
              accept(detail.shift.id);
            }}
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
        </div>
      </PhoneScreenContext.Provider>
    </section>
  );
}
