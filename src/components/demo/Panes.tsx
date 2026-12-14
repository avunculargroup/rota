"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BoardControls, PhoneControls } from "./PaneControls";
import { useStory } from "./useStory";

/**
 * From 1024 px up, the board fills the page and the worker's phone is one click away:
 * it slides in beside the board when asked for, when the story needs it, or with ?phone=1.
 * Below 1024 px the phone is the page itself (no frame, no inner scroll) and the board
 * is left out, since a roster board doesn't fit on a phone (MobileDemo says so).
 */
export function Panes({ board, phone }: { board: ReactNode; phone: ReactNode }) {
  const [phoneOpen, setPhoneOpen] = useState(false);
  const story = useStory();

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("phone") === "1") setPhoneOpen(true);
  }, []);

  // The story's phone steps (Priya's turn, Noor's offer) bring the phone into view.
  const wantsPhone = Boolean(story.step?.showsPhone);
  useEffect(() => {
    if (wantsPhone) setPhoneOpen(true);
  }, [wantsPhone]);

  return (
    <div className="flex items-start gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-3 max-lg:hidden">
        <BoardControls phoneOpen={phoneOpen} onTogglePhone={() => setPhoneOpen((o) => !o)} />
        {board}
      </div>
      <div
        id="pane-phone"
        className={`flex w-full shrink-0 flex-col gap-3 max-lg:-mx-4 max-lg:w-[calc(100%+2rem)] lg:w-[390px] ${phoneOpen ? "lg:motion-safe:animate-[fade-in_150ms_ease-out]" : "lg:hidden"}`}
      >
        <div className="max-lg:hidden">
          <PhoneControls />
        </div>
        {phone}
      </div>
    </div>
  );
}
