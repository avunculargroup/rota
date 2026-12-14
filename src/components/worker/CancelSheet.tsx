"use client";
import * as ToggleGroup from "@radix-ui/react-toggle-group";
import { useState } from "react";
import { formatDay } from "@/domain/clock";
import type { Shift, Site } from "@/domain/types";
import { Button } from "../ui/Button";
import { timeRange } from "./format";
import { Sheet, SheetDescription, SheetTitle } from "./Sheet";

const REASONS = ["I'm unwell", "Family or carer duties", "Transport problem", "Something else"];

type Props = { shift: Shift | null; site: Site | null; onClose: () => void; onCancel: (reason: string) => void };

/** Cancelling asks for a reason, tells the manager, and puts the shift back up for offer. */
export function CancelSheet({ shift, site, onClose, onCancel }: Props) {
  const [reason, setReason] = useState("");
  if (!shift || !site) return null;
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetTitle className="text-page-title">Can't make it?</SheetTitle>
      <SheetDescription className="mt-1 text-body text-muted">
        {formatDay(shift.start)} {timeRange(shift)} · {site.name}. Your manager will be told, and the shift goes back up for others.
      </SheetDescription>
      <ToggleGroup.Root
        type="single"
        aria-label="Reason"
        value={reason}
        onValueChange={setReason}
        className="mt-5 flex flex-col gap-2"
      >
        {REASONS.map((r) => (
          <ToggleGroup.Item
            key={r}
            value={r}
            className="min-h-[52px] cursor-pointer rounded-md border-[1.5px] border-line-strong bg-surface px-4 text-left text-body font-semibold text-ink data-[state=on]:border-accent data-[state=on]:bg-accent-soft data-[state=on]:text-accent"
          >
            {r}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
      <div className="mt-8 flex flex-col items-center gap-2">
        <Button variant="ink" block disabled={!reason} onClick={() => onCancel(reason)}>
          Cancel shift
        </Button>
        <Button variant="quiet" onClick={onClose}>
          Keep this shift
        </Button>
      </div>
    </Sheet>
  );
}
