"use client";
import { useMemo } from "react";
import { storyHolds, storyView, type StoryView } from "@/domain/scenario";
import { useDemoStore } from "@/store/useDemoStore";

/** Where the sick-call story is, as both the desktop bar and the phone's story bar show it. */
export function useStory(): StoryView {
  const scenario = useDemoStore((s) => s.scenario);
  const onPhone = useDemoStore((s) => s.scenarioOnPhone);
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  return useMemo(() => storyView(scenario, onPhone, viewerId), [scenario, onPhone, viewerId]);
}

/** The shift whose button the story wants pressed right now, if it's on this screen. */
export function useStoryTarget(action: "accept" | "widen"): string | null {
  const { target } = useStory();
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  if (!target || target.action !== action) return null;
  if (target.action === "accept" && target.workerId !== viewerId) return null;
  return target.shiftId;
}

/** Whether the story is holding this shift's Accept and Decline back until the presenter's turn. */
export function useStoryHolds(): (shiftId: string) => boolean {
  const scenario = useDemoStore((s) => s.scenario);
  return useMemo(() => (shiftId: string) => storyHolds(scenario, shiftId), [scenario]);
}
