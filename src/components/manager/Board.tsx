"use client";
import * as ToggleGroup from "@radix-ui/react-toggle-group";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatTimeRange, weekdayName } from "@/domain/clock";
import { boardColumns, notOffered, type BoardCard } from "@/domain/selectors";
import { useDemoStore, worldOf } from "@/store/useDemoStore";
import { useStory, useStoryTarget } from "../demo/useStory";
import { cn } from "../ui/cn";
import { STATUS, type BoardStatus } from "../ui/StatusBadge";
import { ShiftCard } from "./ShiftCard";

const ORDER: BoardStatus[] = ["at_risk", "open", "offered", "filled"];
const HIGHLIGHT_MS = 2_400;

/** What a card shows: when any of it changes, the card flashes so people see where to look. */
const looks = (c: BoardCard, status: string) =>
  [status, c.offered, c.seen, c.declined, c.widened, c.filledBy?.name ?? ""].join("|");

const describe = (c: BoardCard) =>
  `${weekdayName(c.shift.start).slice(0, 3)} ${formatTimeRange(c.shift.start, c.shift.end)} at ${c.site.name}`;

/** The roster manager's board: four columns, At risk first, updating live from the store. */
export function Board() {
  const seed = useDemoStore((s) => s.seed);
  const events = useDemoStore((s) => s.events);
  const now = useDemoStore((s) => s.now);
  const widen = useDemoStore((s) => s.widen);
  const [siteId, setSiteId] = useState("all");
  const storyTargetId = useStoryTarget("widen");
  const storyFocusId = useStory().focus;
  const gridRef = useRef<HTMLDivElement>(null);

  const world = useMemo(() => worldOf({ seed, events, now }), [seed, events, now]);
  const board = useMemo(() => boardColumns(world), [world]);

  // Highlight cards whose numbers or column change; announce the ones that change column.
  const previous = useRef<Map<string, string> | null>(null);
  const previousLooks = useRef<Map<string, string>>(new Map());
  const [highlighted, setHighlighted] = useState<Set<string>>(new Set());
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    const current = new Map<string, string>();
    const cards = new Map<string, BoardCard>();
    for (const status of ORDER) {
      for (const c of board[status]) {
        current.set(c.shift.id, status);
        cards.set(c.shift.id, c);
      }
    }
    const prev = previous.current;
    previous.current = current;
    const lastLooks = previousLooks.current;
    const nowLooks = new Map([...cards].map(([id, c]) => [id, looks(c, current.get(id)!)]));
    previousLooks.current = nowLooks;
    if (!prev) return;
    const moved: string[] = [];
    const messages: string[] = [];
    for (const [id, status] of current) {
      if (prev.get(id) === status) continue;
      moved.push(id);
      const word = STATUS[status as BoardStatus].word;
      messages.push(`${describe(cards.get(id)!)} ${prev.has(id) ? "moved to" : "added to"} ${word}`);
    }
    for (const id of prev.keys()) if (!current.has(id)) messages.push(`A shift moved to Closed`);
    if (messages.length) setAnnouncement(messages.join(". "));
    const changed = [...nowLooks].filter(([id, l]) => lastLooks.get(id) !== l).map(([id]) => id);
    if (!changed.length) return;
    setHighlighted(new Set(changed));
    // A shift that's just been filled is the result people are waiting to see: keep it on screen.
    const filled = moved.find((id) => current.get(id) === "filled");
    const el = filled ? gridRef.current?.querySelector<HTMLElement>(`[data-shift-id="${filled}"]`) : null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight || r.right > window.innerWidth) {
        const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
        el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: smooth ? "smooth" : "auto" });
      }
    }
    const t = setTimeout(() => setHighlighted(new Set()), HIGHLIGHT_MS);
    return () => clearTimeout(t);
  }, [board]);

  const inSite = (c: BoardCard) => siteId === "all" || c.shift.siteId === siteId;
  const closed = board.closed;
  const closedText = [
    closed.expired ? `${closed.expired} expired` : null,
    closed.withdrawn ? `${closed.withdrawn} withdrawn` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section aria-label="Manager's board" className="@container min-w-0 flex-1 overflow-hidden rounded-lg border border-line bg-bg">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-surface px-6 py-5">
        <h2 className="text-page-title">Open shifts</h2>
        <ToggleGroup.Root
          type="single"
          aria-label="Site"
          value={siteId}
          onValueChange={(v) => v && setSiteId(v)}
          className="flex flex-wrap gap-2"
        >
          {[{ id: "all", name: "All sites" }, ...seed.sites].map((s) => (
            <ToggleGroup.Item
              key={s.id}
              value={s.id}
              className={cn(
                "min-h-tap cursor-pointer rounded-pill border-[1.5px] border-line-strong bg-surface px-4 text-meta font-semibold text-ink",
                "data-[state=on]:border-ink data-[state=on]:bg-ink data-[state=on]:text-surface",
              )}
            >
              {s.name}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      </header>

      {/* All four columns side by side whenever they fit, phone open or not, so a filled shift stays in view. */}
      <div
        ref={gridRef}
        className="grid grid-cols-[repeat(auto-fit,minmax(232px,1fr))] items-start gap-4 p-4 @4xl:grid-cols-4 @4xl:gap-2.5 @4xl:p-2.5"
      >
        {ORDER.map((status) => {
          const cards = board[status].filter(inSite);
          const { word, Icon, text } = STATUS[status];
          const headingId = `col-${status}`;
          return (
            <section key={status} aria-labelledby={headingId} className="@container flex flex-col gap-3 rounded-md bg-surface-sunk p-3 @max-[15rem]:p-2">
              <h3
                id={headingId}
                className={cn(
                  "flex items-center gap-1.5 px-1 pt-1 pb-2 text-[13px] leading-4 font-bold tracking-[0.06em] uppercase",
                  text,
                  status === "at_risk" ? "border-b-[3px] border-status-risk" : "border-b-2 border-line",
                )}
              >
                <Icon />
                {word} · {cards.length}
              </h3>
              {cards.length === 0 && <p className="px-1 py-2 text-meta text-muted">Nothing here</p>}
              {cards.map((c) => (
                <ShiftCard
                  key={c.shift.id}
                  card={c}
                  now={now}
                  notOffered={status === "at_risk" || status === "offered" ? notOffered(world, c.shift.id) : []}
                  highlighted={highlighted.has(c.shift.id)}
                  storyTarget={storyTargetId === c.shift.id}
                  storyFocus={storyFocusId === c.shift.id}
                  onWiden={() => widen(c.shift.id)}
                />
              ))}
              {status === "filled" && closedText && <p className="px-1 py-1 text-meta text-muted">Closed today: {closedText}</p>}
            </section>
          );
        })}
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </section>
  );
}
