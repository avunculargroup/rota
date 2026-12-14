import type { ReactNode } from "react";

/**
 * From 1024 px up, the board and the phone sit side by side.
 * Below that, the phone is the page itself (no frame, no inner scroll) and the board
 * is swapped for a short note, since a roster board doesn't fit on a phone.
 */
export function Panes({ board, phone }: { board: ReactNode; phone: ReactNode }) {
  return (
    <>
      <p
        data-testid="board-note"
        className="rounded-lg border border-line bg-surface px-4 py-3 text-meta text-muted lg:hidden"
      >
        <span className="font-semibold text-ink">There&rsquo;s a manager&rsquo;s view too.</span> Open this
        link on a desktop to see the roster board update alongside the phone.
      </p>
      <div className="flex items-start gap-6">
        <div className="min-w-0 flex-1 max-lg:hidden">{board}</div>
        <div className="w-full shrink-0 max-lg:-mx-4 max-lg:w-[calc(100%+2rem)] lg:w-[390px]">{phone}</div>
      </div>
    </>
  );
}
