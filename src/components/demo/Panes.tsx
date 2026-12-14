"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SCENARIO } from "@/domain/scenario";
import { useDemoStore } from "@/store/useDemoStore";
import { BoardControls, PhoneControls } from "./PaneControls";

/**
 * From 1024 px up, the board fills the page and the worker's phone is one click away:
 * it slides in beside the board when asked for, when the story needs it, or with ?phone=1.
 * Below 1024 px the phone is the page itself (no frame, no inner scroll) and the board
 * is left out, since a roster board doesn't fit on a phone (MobileDemo says so).
 */
export function Panes({ board, phone }: { board: ReactNode; phone: ReactNode }) {
  const [phoneOpen, setPhoneOpen] = useState(false);
  const scenario = useDemoStore((s) => s.scenario);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("phone") === "1") setPhoneOpen(true);
  }, []);

  // The story's phone steps (Priya's turn, Noor's offer) bring the phone into view.
  const current = scenario.waiting ? SCENARIO[scenario.next] : scenario.next > 0 ? SCENARIO[scenario.next - 1] : null;
  const wantsPhone = Boolean(current?.showsPhone);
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
