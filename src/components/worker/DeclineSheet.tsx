"use client";
import * as ToggleGroup from "@radix-ui/react-toggle-group";
import { useState } from "react";
import { weekdayName } from "@/domain/clock";
import type { DeclineReason, Shift, Site } from "@/domain/types";
import { Button } from "../ui/Button";
import { cn } from "../ui/cn";
import { CalendarIcon } from "../ui/icons";
import { shortDay, timeRange } from "./format";
import { Sheet, SheetDescription, SheetTitle } from "./Sheet";

const REASONS: { value: DeclineReason; label: string }[] = [
  { value: "too_far", label: "Too far" },
  { value: "pay", label: "Pay" },
  { value: "already_busy", label: "Already busy" },
  { value: "other", label: "Other" },
];

const choice = cn(
  "min-h-tap cursor-pointer whitespace-nowrap rounded-pill border-[1.5px] border-line-strong bg-surface px-2 text-body font-semibold text-ink",
  "data-[state=on]:border-accent data-[state=on]:bg-accent data-[state=on]:text-accent-ink",
);

const option = cn(
  "min-h-[52px] cursor-pointer rounded-md border-[1.5px] border-line-strong bg-surface px-3 text-body font-semibold text-ink",
  "data-[state=on]:border-accent data-[state=on]:bg-accent-soft data-[state=on]:text-accent",
);

type Props = {
  shift: Shift | null;
  site: Site | null;
  onClose: () => void;
  onDecline: (reason: DeclineReason | undefined, markUnavailable: boolean) => void;
};

/** Decline with an optional one-tap reason. "Already busy" offers to mark the time unavailable. */
export function DeclineSheet({ shift, site, onClose, onDecline }: Props) {
  const [reason, setReason] = useState<DeclineReason | "">("");
  const [mark, setMark] = useState<"mark" | "just">("mark");
  if (!shift || !site) return null;
  const when = `${weekdayName(shift.start)} ${timeRange(shift)}`;
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetTitle className="text-page-title">Not this one?</SheetTitle>
      <SheetDescription className="mt-1 text-body text-muted">
        {shortDay(shift.start)} {timeRange(shift)} · {site.name}. A reason helps your manager, but it's optional.
      </SheetDescription>

      <ToggleGroup.Root
        type="single"
        aria-label="Reason"
        value={reason}
        onValueChange={(v) => setReason(v as DeclineReason | "")}
        className="mt-5 grid grid-cols-2 gap-3"
      >
        {REASONS.map((r) => (
          <ToggleGroup.Item key={r.value} value={r.value} className={option}>
            {r.label}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>

      {reason === "already_busy" && (
        <div className="mt-4 rounded-md border border-line bg-bg p-4">
          <div className="flex gap-3">
            <CalendarIcon className="mt-0.5 shrink-0" />
            <p className="text-body">Mark {when} as unavailable? You won't get offers for that time.</p>
          </div>
          <ToggleGroup.Root
            type="single"
            aria-label="Mark this time unavailable"
            value={mark}
            onValueChange={(v) => v && setMark(v as "mark" | "just")}
            className="mt-3 grid grid-cols-2 gap-3"
          >
            <ToggleGroup.Item value="mark" className={choice}>
              Mark unavailable
            </ToggleGroup.Item>
            <ToggleGroup.Item value="just" className={choice}>
              Just this shift
            </ToggleGroup.Item>
          </ToggleGroup.Root>
        </div>
      )}

      <div className="mt-8 flex flex-col items-center gap-2">
        <Button
          variant="ink"
          block
          onClick={() => onDecline(reason || undefined, reason === "already_busy" && mark === "mark")}
        >
          Decline shift
        </Button>
        <Button variant="quiet" onClick={onClose}>
          Keep it in my list
        </Button>
      </div>
    </Sheet>
  );
}
