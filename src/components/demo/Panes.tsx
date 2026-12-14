import type { ReactNode } from "react";
import { BoardControls, PhoneControls } from "./PaneControls";

/**
 * From 1024 px up, the board and the phone sit side by side, each with its own controls above it.
 * Below that, the phone is the page itself (no frame, no inner scroll) and the board
 * is left out, since a roster board doesn't fit on a phone (MobileDemo says so).
 */
export function Panes({ board, phone }: { board: ReactNode; phone: ReactNode }) {
  return (
    <>
      <div className="flex items-start gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-3 max-lg:hidden">
          <BoardControls />
          {board}
        </div>
        <div className="flex w-full shrink-0 flex-col gap-3 max-lg:-mx-4 max-lg:w-[calc(100%+2rem)] lg:w-[390px]">
          <div className="max-lg:hidden">
            <PhoneControls />
          </div>
          {phone}
        </div>
      </div>
    </>
  );
}
