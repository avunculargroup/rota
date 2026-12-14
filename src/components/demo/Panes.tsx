import type { ReactNode } from "react";

/**
 * From 1024 px up, the board and the phone sit side by side.
 * Below that, the phone is the page itself (no frame, no inner scroll) and the board
 * is left out, since a roster board doesn't fit on a phone (MobileDemo says so).
 */
export function Panes({ board, phone }: { board: ReactNode; phone: ReactNode }) {
  return (
    <>
      <div className="flex items-start gap-6">
        <div className="min-w-0 flex-1 max-lg:hidden">{board}</div>
        <div className="w-full shrink-0 max-lg:-mx-4 max-lg:w-[calc(100%+2rem)] lg:w-[390px]">{phone}</div>
      </div>
    </>
  );
}
