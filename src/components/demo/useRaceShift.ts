"use client";
import { useMemo } from "react";
import { raceShift } from "@/domain/selectors";
import { useDemoStore, worldOf } from "@/store/useDemoStore";

/** The race: the first live offer on the viewer's phone that someone else could take first. */
export function useRaceShift(): string | null {
  const seed = useDemoStore((s) => s.seed);
  const events = useDemoStore((s) => s.events);
  const now = useDemoStore((s) => s.now);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  return useMemo(() => raceShift(worldOf({ seed, events, now }), viewerId), [seed, events, now, viewerId]);
}
