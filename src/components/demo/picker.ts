import type { Worker } from "@/domain/types";

/**
 * The people worth viewing the demo as: each one's phone shows something the others don't.
 * The rest of the seed's workers are there to be ruled out, so "Why weren't others offered?"
 * has real reasons to list; viewed as one of them, the phone is mostly empty.
 */
export const PICKER_WORKER_IDS = ["w-priya", "w-sam", "w-zoe", "w-hamish", "w-noor"] as const;

/** Who the viewer picker lists: the people above, plus whoever is on screen now if they're not one. */
export function pickerWorkers(workers: Worker[], currentId: string): Worker[] {
  const ids = new Set<string>(PICKER_WORKER_IDS);
  return workers.filter((w) => ids.has(w.id) || w.id === currentId);
}
