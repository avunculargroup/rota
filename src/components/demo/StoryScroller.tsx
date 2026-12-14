"use client";
import { useEffect } from "react";
import { useDemoStore } from "@/store/useDemoStore";
import { useStory } from "./useStory";

const GAP = 16;

/**
 * When the story waits for a button, bring that button into view: clear of the phone's
 * pinned story bar and sticky header below 1024 px, and inside the phone frame above it.
 */
export function StoryScroller() {
  const { target } = useStory();
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const key = target ? `${target.action}:${target.shiftId}:${viewerId}` : null;

  useEffect(() => {
    if (!key) return;
    let frame = 0;
    let tries = 0;
    const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches ? "smooth" : "auto";
    const reveal = () => {
      // Wait for the phone to open and the story bar to settle at its new height.
      const el = [...document.querySelectorAll<HTMLElement>("[data-story-target]")].find((e) => e.offsetParent !== null);
      if (!el) {
        if (tries++ < 60) frame = requestAnimationFrame(reveal);
        return;
      }
      if (window.matchMedia("(min-width: 1024px)").matches) {
        el.scrollIntoView({ block: "nearest", behavior: smooth });
        return;
      }
      const root = getComputedStyle(document.documentElement);
      const barH = parseFloat(root.getPropertyValue("--story-h")) || 0;
      const header = document.querySelector<HTMLElement>("[data-phone-header]")?.getBoundingClientRect().bottom ?? 0;
      const r = el.getBoundingClientRect();
      const bottomLimit = window.innerHeight - barH - GAP;
      const topLimit = Math.max(0, header) + GAP;
      const by = r.bottom > bottomLimit ? r.bottom - bottomLimit : r.top < topLimit ? r.top - topLimit : 0;
      if (by) window.scrollBy({ top: by, behavior: smooth });
    };
    // Two frames: one for React to render the target, one for the bar's ResizeObserver.
    frame = requestAnimationFrame(() => (frame = requestAnimationFrame(reveal)));
    return () => cancelAnimationFrame(frame);
  }, [key]);

  return null;
}
