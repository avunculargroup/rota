"use client";
import type { MyShift } from "@/domain/selectors";
import type { ISODateTime } from "@/domain/types";
import { dayHeading, timeRange } from "./format";

/** Accepted and rostered shifts still to come. Cancel and the accepted badge arrive in T8. */
export function MyShifts({ shifts, now }: { shifts: MyShift[]; now: ISODateTime }) {
  if (shifts.length === 0) {
    return <p className="px-2 py-12 text-center text-body text-muted">No shifts coming up.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      {shifts.map(({ shift, site, role }) => (
        <section key={shift.id} aria-labelledby={`mine-${shift.id}`}>
          <h3 id={`mine-${shift.id}`} className="mt-2 mb-2 text-label text-muted uppercase">
            {dayHeading(shift.start, now)}
          </h3>
          <article className="flex flex-col gap-1 rounded-md border border-line bg-surface p-4">
            <span className="text-offer-time">{timeRange(shift)}</span>
            <span className="text-meta text-muted">{[site.name, role.name, `$${shift.pay}`].join(" · ")}</span>
          </article>
        </section>
      ))}
    </div>
  );
}
