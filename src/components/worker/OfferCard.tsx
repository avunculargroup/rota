"use client";
import { formatDay } from "@/domain/clock";
import type { FeedItem } from "@/domain/selectors";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { cn } from "../ui/cn";
import { ChevronRightIcon, Spinner } from "../ui/icons";
import { pay, sentence, timeRange, travel } from "./format";

type Props = {
  item: FeedItem;
  pending: boolean;
  storyTarget?: boolean; // the sick-call story is waiting for this Accept
  held?: boolean; // the story's shift before the presenter's turn: shown, but not yet theirs to take
  arrived?: boolean; // landed while the phone was on screen and not looked at yet
  similar: FeedItem[];
  onOpen: (shiftId: string) => void;
  onAccept: () => void;
  onDecline: () => void;
};

/**
 * One offer, ordered by what decides it: when, pay, where, then why. The whole
 * card opens details. States: default, pending, just filled, withdrawn.
 */
export function OfferCard({ item, pending, storyTarget, held, arrived, similar, onOpen, onAccept, onDecline }: Props) {
  const { shift, site, role, source, reason, offerStatus } = item;
  const gone = offerStatus === "lost" || offerStatus === "withdrawn";
  const label = `${formatDay(shift.start)}, ${timeRange(shift)}`;

  if (gone) {
    return (
      <>
        <article aria-label={label} className="flex flex-col gap-2 rounded-md border border-line bg-surface p-4">
          <span className="text-offer-time text-muted">{timeRange(shift)}</span>
          <span className="text-meta text-muted">
            {site.name} · {role.name}
          </span>
          <p className="border-t border-line pt-2 text-body font-semibold">
            {offerStatus === "lost"
              ? "Just filled by someone else. Sorry, you weren't quite in time."
              : "Your manager withdrew this shift."}
          </p>
          <Button block disabled>
            Accept
          </Button>
        </article>
        {offerStatus === "lost" && similar.length > 0 && (
          <div className="mt-2">
            <h4 id={`similar-${shift.id}`} className="mb-2 text-body font-semibold">
              Similar shifts you can take
            </h4>
            <ul aria-labelledby={`similar-${shift.id}`} className="flex flex-col gap-2">
              {similar.map((s) => (
                <li key={s.shift.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(s.shift.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border border-line bg-surface p-4 text-left"
                  >
                    <span className="flex flex-col">
                      <span className="text-body font-bold">
                        {formatDay(s.shift.start)} · {timeRange(s.shift)}
                      </span>
                      <span className="text-meta text-muted">
                        {s.site.name} · {s.role.name} · ${s.shift.pay}
                      </span>
                    </span>
                    <ChevronRightIcon className="shrink-0 text-muted" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </>
    );
  }

  const meta = [site.name, role.name, travel(item.travelMinutes)].filter(Boolean).join(" · ");
  return (
    <article
      aria-label={label}
      aria-busy={pending}
      onClick={() => !pending && onOpen(shift.id)}
      data-arrived={arrived ? "" : undefined}
      className={cn(
        "flex flex-col gap-2 rounded-md border border-line bg-surface p-4",
        !pending && "cursor-pointer",
        arrived && "story-focus motion-safe:animate-[card-flash_2.4s_ease-out]",
      )}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpen(shift.id);
        }}
        disabled={pending}
        className="-m-1 flex cursor-pointer flex-col gap-1 rounded-sm p-1 text-left disabled:cursor-default"
      >
        <span className="text-offer-time">{timeRange(shift)}</span>
        <span className="text-body font-semibold">{pay(shift)}</span>
        <span className="text-meta text-muted">{meta}</span>
        <span className="sr-only">, details</span>
      </button>
      <div className="flex flex-wrap gap-2">
        {arrived && (
          <span data-testid="offer-new" className="inline-flex h-[26px] items-center self-start rounded-sm bg-ink px-[10px] text-chip text-surface">
            New
          </span>
        )}
        <Chip tone={source === "team" ? "team" : "neutral"}>{source === "team" ? "Your team" : "Marketplace"}</Chip>
      </div>
      {reason && <p className="border-t border-line pt-2 text-body">{sentence(reason)}</p>}
      {held && (
        <p data-testid="story-held" className="text-meta text-muted">
          You&rsquo;ll take this one at step 6 of the story.
        </p>
      )}
      <div className="mt-1 grid grid-cols-2 gap-3" onClick={(e) => e.stopPropagation()}>
        <Button onClick={onDecline} disabled={pending || held}>
          Decline
        </Button>
        <Button
          variant="primary"
          onClick={onAccept}
          disabled={pending || held}
          data-story-target={storyTarget && !pending ? "" : undefined}
          className={cn(
            pending && "disabled:border-accent disabled:bg-accent disabled:text-accent-ink disabled:opacity-80",
            storyTarget && !pending && "story-target",
          )}
        >
          {pending ? (
            <>
              <Spinner />
              Accepting…
            </>
          ) : (
            "Accept"
          )}
        </Button>
      </div>
    </article>
  );
}
