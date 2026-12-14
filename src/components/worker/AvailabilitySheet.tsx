"use client";
import { formatWindow } from "@/domain/clock";
import type { Unavailability } from "@/domain/types";
import { Button } from "../ui/Button";
import { Sheet, SheetClose, SheetDescription, SheetTitle } from "./Sheet";

/** Read-only: the times a worker has marked unavailable. Editing them isn't part of the demo. */
export function AvailabilitySheet({ open, windows, onClose }: { open: boolean; windows: Unavailability[]; onClose: () => void }) {
  if (!open) return null;
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetTitle className="text-page-title">Your availability</SheetTitle>
      <SheetDescription className="mt-1 text-body text-muted">
        {windows.length ? "You won't get offers for these times." : "You haven't marked any time as unavailable."}
      </SheetDescription>
      {windows.length > 0 && (
        <ul className="mt-4 flex flex-col">
          {windows.map((w, i) => (
            <li key={`${w.start}-${i}`} className={i === 0 ? "py-3 text-body" : "border-t border-line py-3 text-body"}>
              {formatWindow(w.start, w.end)}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 rounded-md bg-surface-sunk px-4 py-3 text-meta text-muted">
        Changing availability isn't part of this demo.
      </p>
      <SheetClose asChild>
        <Button block className="mt-6">
          Done
        </Button>
      </SheetClose>
    </Sheet>
  );
}
