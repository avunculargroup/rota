"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/components/ui/cn";

type Pane = "board" | "phone";

/** Below 1024 px, one pane at a time behind two tabs; from 1024 px up, both side by side. */
export function PaneSwitcher({ board, phone }: { board: ReactNode; phone: ReactNode }) {
  const [pane, setPane] = useState<Pane>("board");
  const tab = (id: Pane, label: string) => (
    <button
      type="button"
      role="tab"
      id={`pane-tab-${id}`}
      aria-selected={pane === id}
      aria-controls={`pane-${id}`}
      onClick={() => setPane(id)}
      className={cn(
        "min-h-tap flex-1 rounded-pill px-4 text-body font-semibold",
        pane === id ? "bg-ink text-surface" : "text-ink",
      )}
    >
      {label}
    </button>
  );
  return (
    <>
      <div role="tablist" aria-label="Pane" className="flex gap-1 rounded-pill border border-line bg-surface p-1 lg:hidden">
        {tab("board", "Board")}
        {tab("phone", "Phone")}
      </div>
      <div className="flex items-start gap-6">
        <div id="pane-board" role="tabpanel" aria-labelledby="pane-tab-board" className={cn("min-w-0 flex-1", pane !== "board" && "max-lg:hidden")}>
          {board}
        </div>
        <div id="pane-phone" role="tabpanel" aria-labelledby="pane-tab-phone" className={cn("w-full max-w-[390px] shrink-0 max-lg:mx-auto lg:w-[390px]", pane !== "phone" && "max-lg:hidden")}>
          {phone}
        </div>
      </div>
    </>
  );
}
