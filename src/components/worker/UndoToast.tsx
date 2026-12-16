"use client";
import { useEffect, useRef, useState } from "react";
import { winningAccept } from "@/domain/lifecycle";
import type { DemoEvent } from "@/domain/types";
import type { DemoState } from "@/store/useDemoStore";
import { cn } from "../ui/cn";

type Props = {
  undo: DemoState["undo"];
  events: DemoEvent[];
  canUndo?: boolean; // off while the story plays: undoing Priya's accept would leave the story stranded
  onUndo: () => void;
};

const ADDED_MS = 3_000;

/** "Shift accepted" with Undo for 10 seconds, then "Added to My shifts", then gone. */
export function UndoToast({ undo, events, canUndo = true, onUndo }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [added, setAdded] = useState(false);
  const last = useRef<DemoState["undo"]>(null);

  // Count down from the store's real-time expiry.
  useEffect(() => {
    if (!undo) return;
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((undo.expiresAtMs - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [undo]);

  // When the window closes and they still hold the shift, confirm where it went.
  useEffect(() => {
    const prev = last.current;
    last.current = undo;
    if (undo) {
      setAdded(false);
      return;
    }
    // Without Undo the toast already said where the shift went.
    if (!prev || !canUndo || winningAccept(events, prev.shiftId)?.workerId !== prev.workerId) return;
    setAdded(true);
    const id = setTimeout(() => setAdded(false), ADDED_MS);
    return () => clearTimeout(id);
  }, [undo, events, canUndo]);

  const visible = Boolean(undo) || added;
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-[calc(var(--story-h,0px)+max(1rem,env(safe-area-inset-bottom)))] z-10 lg:absolute lg:bottom-4">
      <div
        role="status"
        className={cn(
          "pointer-events-auto flex min-h-14 items-center justify-between gap-3 rounded-md bg-ink py-1.5 pr-1.5 pl-4 text-body text-surface shadow-sheet",
          "transition-opacity duration-300",
          visible ? "opacity-100" : "invisible opacity-0",
        )}
      >
        {undo && !canUndo ? (
          <span className="py-2.5">Shift accepted. Added to My shifts</span>
        ) : undo ? (
          <>
            <span>
              Shift accepted<span className="sr-only">. You can undo for 10 seconds.</span>
            </span>
            {/* The ticking countdown is hidden from screen readers so the live region doesn't announce it every second. */}
            <button
              type="button"
              onClick={onUndo}
              className="min-h-tap min-w-tap cursor-pointer rounded-pill px-3 font-semibold text-accent-on-dark"
            >
              Undo<span aria-hidden="true"> · {secondsLeft} s</span>
            </button>
          </>
        ) : added ? (
          <span className="py-2.5">Added to My shifts</span>
        ) : null}
      </div>
    </div>
  );
}
