"use client";
import { toMs } from "@/domain/clock";
import { JUST_CHANGED_MINUTES, type MyShift } from "@/domain/selectors";
import type { ISODateTime } from "@/domain/types";
import { cn } from "../ui/cn";
import { StatusBadge } from "../ui/StatusBadge";
import { dayHeading, timeRange } from "./format";

type Props = { shifts: MyShift[]; now: ISODateTime; onCancel: (shiftId: string) => void };

/** Accepted and rostered shifts still to come. Shifts taken through an offer can be cancelled. */
export function MyShifts({ shifts, now, onCancel }: Props) {
  if (shifts.length === 0) {
    return <p className="px-2 py-12 text-center text-body text-muted">No shifts coming up.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      {shifts.map(({ shift, site, role, source, acceptedAt }) => {
        const justNow = acceptedAt != null && (toMs(now) - toMs(acceptedAt)) / 60_000 < JUST_CHANGED_MINUTES;
        return (
          <section key={shift.id} aria-labelledby={`mine-${shift.id}`}>
            <h3 id={`mine-${shift.id}`} className="mt-2 mb-2 text-label text-muted uppercase">
              {dayHeading(shift.start, now)}
            </h3>
            <article
              className={cn(
                "flex flex-col gap-1 rounded-md bg-surface p-4",
                justNow ? "border-2 border-status-filled" : "border border-line",
              )}
            >
              {justNow && <StatusBadge status="filled">Accepted just now</StatusBadge>}
              <span className={cn("text-offer-time", justNow && "mt-1")}>{timeRange(shift)}</span>
              <span className="text-meta text-muted">{[site.name, role.name, `$${shift.pay}`].join(" · ")}</span>
              {source === "accepted" && (
                <button
                  type="button"
                  onClick={() => onCancel(shift.id)}
                  className="mt-1 min-h-tap cursor-pointer self-start text-body font-semibold text-accent underline underline-offset-[3px]"
                >
                  Can't make it?
                </button>
              )}
            </article>
          </section>
        );
      })}
    </div>
  );
}
