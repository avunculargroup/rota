"use client";
import type { FeedDay, FeedItem, NotShownItem } from "@/domain/selectors";
import type { ISODateTime } from "@/domain/types";
import { CalendarIcon } from "../ui/icons";
import { dayHeading } from "./format";
import { NotShownList } from "./NotShownList";
import { OfferCard } from "./OfferCard";

type Props = {
  days: FeedDay[];
  now: ISODateTime;
  pendingId: string | null;
  storyTargetId: string | null;
  held: (shiftId: string) => boolean; // the story is holding this offer back until the presenter's turn
  similarFor: (shiftId: string) => FeedItem[];
  notShown: NotShownItem[];
  onOpen: (shiftId: string) => void;
  onAccept: (shiftId: string) => void;
  onDecline: (shiftId: string) => void;
  onAvailability: () => void;
};

/** Offers grouped by day, soonest first; an empty state; then what's hidden and why. */
export function Feed({ days, now, pendingId, storyTargetId, held, similarFor, notShown, onOpen, onAccept, onDecline, onAvailability }: Props) {
  return (
    <div className="flex flex-col">
      {days.length === 0 ? (
        <div className="flex flex-col items-center rounded-md border border-line bg-surface px-6 py-8 text-center">
          <CalendarIcon size={32} className="text-muted" />
          <p className="mt-3 text-body font-bold">No extra shifts you can take right now</p>
          <p className="mt-1 text-meta text-muted">We'll let you know when one comes up.</p>
          <button
            type="button"
            onClick={onAvailability}
            className="mt-2 min-h-tap cursor-pointer px-2 text-body font-semibold text-accent underline underline-offset-[3px]"
          >
            Update my availability
          </button>
        </div>
      ) : (
        days.map((day, i) => (
          <section key={day.date} aria-labelledby={`day-${day.date}`} className={i === 0 ? "" : "mt-4"}>
            <h3 id={`day-${day.date}`} className="mt-2 mb-2 text-label text-muted uppercase">
              {dayHeading(day.items[0]!.shift.start, now)}
            </h3>
            <div className="flex flex-col gap-4">
              {day.items.map((item) => (
                <div key={item.shift.id}>
                  <OfferCard
                    item={item}
                    pending={pendingId === item.shift.id}
                    storyTarget={storyTargetId === item.shift.id}
                    held={held(item.shift.id)}
                    similar={item.offerStatus === "lost" ? similarFor(item.shift.id) : []}
                    onOpen={onOpen}
                    onAccept={() => onAccept(item.shift.id)}
                    onDecline={() => onDecline(item.shift.id)}
                  />
                </div>
              ))}
            </div>
          </section>
        ))
      )}
      {notShown.length > 0 && <NotShownList items={notShown} onAvailability={onAvailability} />}
    </div>
  );
}
