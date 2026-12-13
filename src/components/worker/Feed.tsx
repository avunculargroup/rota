"use client";
import { formatDay } from "@/domain/clock";
import type { FeedDay } from "@/domain/selectors";
import type { ISODateTime } from "@/domain/types";
import { dayHeading } from "./format";
import { OfferCard } from "./OfferCard";

type Props = {
  days: FeedDay[];
  now: ISODateTime;
  onOpen: (shiftId: string) => void;
  onAccept: (shiftId: string) => void;
  onDecline: (shiftId: string) => void;
};

/** Offers grouped by day, soonest first. */
export function Feed({ days, now, onOpen, onAccept, onDecline }: Props) {
  if (days.length === 0) {
    return (
      <div className="px-2 py-12 text-center">
        <p className="text-body font-semibold">No extra shifts you can take right now</p>
        <p className="mt-1 text-meta text-muted">We'll let you know when one comes up.</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col">
      {days.map((day, i) => (
        <section key={day.date} aria-labelledby={`day-${day.date}`} className={i === 0 ? "" : "mt-4"}>
          <h3 id={`day-${day.date}`} className="mt-2 mb-2 text-label text-muted uppercase">
            {dayHeading(day.items[0]!.shift.start, now)}
          </h3>
          <div className="flex flex-col gap-4">
            {day.items.map((item) => (
              <OfferCard
                key={item.shift.id}
                item={item}
                dayLabel={formatDay(item.shift.start)}
                onOpen={() => onOpen(item.shift.id)}
                onAccept={() => onAccept(item.shift.id)}
                onDecline={() => onDecline(item.shift.id)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
