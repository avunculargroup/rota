"use client";
import { useMemo } from "react";
import { feedFor } from "@/domain/selectors";
import { useDemoStore, worldOf } from "@/store/useDemoStore";

/** The race: the first live offer on the viewer's phone, which "someone else" can take. */
export function useRaceShift(): string | null {
  const seed = useDemoStore((s) => s.seed);
  const events = useDemoStore((s) => s.events);
  const now = useDemoStore((s) => s.now);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  return useMemo(() => {
    const items = feedFor(worldOf({ seed, events, now }), viewerId).flatMap((d) => d.items);
    return items.find((i) => i.offerStatus === "sent" || i.offerStatus === "seen")?.shift.id ?? null;
  }, [seed, events, now, viewerId]);
}
