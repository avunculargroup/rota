import type { BoardCard } from "./selectors";

/** What moved on one board card since the last look: how many more were offered, saw it or said no. */
export type CardChange = {
  fresh: boolean; // a different shift, or the first look: nothing to compare with
  offered: number;
  seen: number;
  declined: number;
  status: boolean; // it moved column
  widened: boolean; // it went to the marketplace
  filled: boolean; // someone took it
};

const NONE: Omit<CardChange, "fresh"> = { offered: 0, seen: 0, declined: 0, status: false, widened: false, filled: false };

/**
 * The difference between two looks at the same card. Counts only go up as a story plays, so a
 * count that went down (the story went back) is treated as a fresh look, with nothing marked.
 */
export function cardChange(prev: BoardCard | null, next: BoardCard): CardChange {
  if (!prev || prev.shift.id !== next.shift.id) return { fresh: true, ...NONE };
  const offered = next.offered - prev.offered;
  const seen = next.seen - prev.seen;
  const declined = next.declined - prev.declined;
  if (offered < 0 || seen < 0 || declined < 0 || (prev.widened && !next.widened) || (prev.filledBy && !next.filledBy)) {
    return { fresh: true, ...NONE };
  }
  return {
    fresh: false,
    offered,
    seen,
    declined,
    status: prev.status !== next.status,
    widened: !prev.widened && next.widened,
    filled: !prev.filledBy && Boolean(next.filledBy),
  };
}

/** Whether anything on the card moved. */
export function changed(c: CardChange): boolean {
  return c.fresh || c.offered > 0 || c.seen > 0 || c.declined > 0 || c.status || c.widened || c.filled;
}
