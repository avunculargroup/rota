"use client";
import { useId, useState } from "react";
import { formatDuration, formatTimeRange, relativeDay, toMs } from "@/domain/clock";
import { JUST_CHANGED_MINUTES, type BoardCard, type NotOffered } from "@/domain/selectors";
import type { DeclineReason, ISODateTime } from "@/domain/types";
import { Button } from "../ui/Button";
import { cn } from "../ui/cn";
import { StatusBadge } from "../ui/StatusBadge";

const DECLINE_WORDS: Record<DeclineReason, string> = {
  too_far: "said too far",
  pay: "said pay",
  already_busy: "already busy",
  other: "other reason",
};

type Props = {
  card: BoardCard;
  now: ISODateTime;
  notOffered: NotOffered[];
  highlighted: boolean;
  storyTarget?: boolean; // the sick-call story is waiting for this Offer to marketplace
  storyFocus?: boolean; // the shift the story is about right now
  onWiden: () => void;
};

/** One shift on the board: what's happened, and at most one next step. */
export function ShiftCard({ card, now, notOffered, highlighted, storyTarget, storyFocus, onWiden }: Props) {
  const { shift, site, role, status } = card;
  const [showWhy, setShowWhy] = useState(false);
  const whyId = useId();

  const minutesToStart = (toMs(shift.start) - toMs(now)) / 60_000;
  const meta = [site.name, role.name, status === "at_risk" ? `starts in ${formatDuration(minutesToStart)}` : null]
    .filter(Boolean)
    .join(" · ");
  const justFilled =
    status === "filled" && card.filledAt != null && (toMs(now) - toMs(card.filledAt)) / 60_000 < JUST_CHANGED_MINUTES;
  const grouped = (Object.entries(card.declinesByReason) as [DeclineReason, number][])
    .filter(([, n]) => n > 0)
    .map(([reason, n]) => `${n} ${DECLINE_WORDS[reason]}`)
    .join(" · ");
  const live = status !== "filled";

  return (
    <article
      data-shift-id={shift.id}
      aria-label={`${relativeDay(shift.start, now)}, ${formatTimeRange(shift.start, shift.end)}, ${site.name}`}
      className={cn(
        "flex flex-col gap-1.5 rounded-md bg-surface px-4 py-3.5 @max-[15rem]:px-3",
        status === "at_risk" ? "border-2 border-status-risk" : justFilled ? "border-2 border-status-filled" : "border border-line",
        storyFocus && "story-focus",
        highlighted && "motion-safe:animate-[card-flash_2.4s_ease-out]",
      )}
    >
      {storyFocus && (
        <span data-testid="story-focus" className="self-start rounded-pill bg-accent-soft px-2.5 py-0.5 text-label text-accent uppercase">
          In the story
        </span>
      )}
      {justFilled && <StatusBadge status="filled">Just now</StatusBadge>}
      <span className="text-card-time @max-[15rem]:text-[16px] @max-[15rem]:leading-[22px]">
        {relativeDay(shift.start, now)}, {formatTimeRange(shift.start, shift.end)}
      </span>
      <span className="text-meta text-muted">{meta}</span>

      {status === "filled" && card.filledBy ? (
        <span className="text-card-stat">
          Filled by {card.filledBy.name} in {formatDuration(card.filledBy.minutesToFill)}
        </span>
      ) : card.offered === 0 ? (
        <span className="text-card-stat">Checking who can take it</span>
      ) : (
        <>
          <span className="text-card-stat">
            {card.offered} offered · {card.seen} seen · {card.declined ? `${card.declined} declined` : "no declines"}
          </span>
          {grouped && <span className="text-card-stat">{grouped}</span>}
        </>
      )}
      {card.widened && <span className="text-card-stat text-accent">Offered on the marketplace</span>}

      {live && notOffered.length > 0 && (
        <>
          <button
            type="button"
            aria-expanded={showWhy}
            aria-controls={whyId}
            onClick={() => setShowWhy((v) => !v)}
            className="-mx-1 min-h-tap cursor-pointer self-start rounded-sm px-1 text-left text-card-stat text-accent underline underline-offset-[3px]"
          >
            Why weren't others offered?
          </button>
          {showWhy && (
            <div id={whyId} className="rounded-md border border-line bg-bg px-3 py-3">
              <p id={`${whyId}-label`} className="text-label text-muted uppercase">
                Not offered
              </p>
              <ul aria-labelledby={`${whyId}-label`} className="mt-2 flex flex-col gap-2">
                {notOffered.map(({ worker, reasons }) => (
                  <li key={worker.id} className="text-meta">
                    <span className="block font-semibold">
                      {worker.firstName} {worker.lastInitial}.
                    </span>
                    <span className="block text-muted">{reasons[0]}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {status === "at_risk" && !card.widened && (
        <Button
          variant="primary"
          block
          data-story-target={storyTarget ? "" : undefined}
          className={cn("mt-2 px-3 text-[15px] leading-5 @max-[15rem]:text-meta", storyTarget && "story-target")}
          onClick={onWiden}
        >
          Offer to marketplace
        </Button>
      )}
    </article>
  );
}
