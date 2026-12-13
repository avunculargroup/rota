import { formatDay, formatTimeRange, isSameDay, weekdayName } from "@/domain/clock";
import type { ISODateTime, Shift } from "@/domain/types";

export const timeRange = (s: Shift) => formatTimeRange(s.start, s.end);
export const pay = (s: Shift) => `$${s.pay} for this shift`;
export const travel = (minutes: number | null) => (minutes == null ? null : `${minutes} min away`);
export const dayHeading = (iso: ISODateTime, now: ISODateTime) => `${formatDay(iso)}${isSameDay(iso, now) ? " · today" : ""}`;
export const shortDay = (iso: ISODateTime) => weekdayName(iso).slice(0, 3);
/** Reasons come from the rules without a full stop; on the card they read as a sentence. */
export const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);
