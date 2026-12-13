"use client";
import type { FeedItem } from "@/domain/selectors";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { pay, sentence, timeRange, travel } from "./format";

type Props = {
  item: FeedItem;
  dayLabel: string;
  onOpen: () => void;
  onAccept: () => void;
  onDecline: () => void;
};

/** One offer, ordered by what decides it: when, pay, where, then why. The whole card opens details. */
export function OfferCard({ item, dayLabel, onOpen, onAccept, onDecline }: Props) {
  const { shift, site, role, source, reason } = item;
  const meta = [site.name, role.name, travel(item.travelMinutes)].filter(Boolean).join(" · ");
  return (
    <article
      aria-label={`${dayLabel}, ${timeRange(shift)}`}
      onClick={onOpen}
      className="flex cursor-pointer flex-col gap-2 rounded-md border border-line bg-surface p-4"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
        className="-m-1 flex cursor-pointer flex-col gap-1 rounded-sm p-1 text-left"
      >
        <span className="text-offer-time">{timeRange(shift)}</span>
        <span className="text-body font-semibold">{pay(shift)}</span>
        <span className="text-meta text-muted">{meta}</span>
        <span className="sr-only">, details</span>
      </button>
      <Chip tone={source === "team" ? "team" : "neutral"}>{source === "team" ? "Your team" : "Marketplace"}</Chip>
      {reason && <p className="border-t border-line pt-2 text-body">{sentence(reason)}</p>}
      <div className="mt-1 grid grid-cols-2 gap-3" onClick={(e) => e.stopPropagation()}>
        <Button onClick={onDecline}>Decline</Button>
        <Button variant="primary" onClick={onAccept}>Accept</Button>
      </div>
    </article>
  );
}
