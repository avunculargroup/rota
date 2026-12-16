"use client";
import { useEffect } from "react";
import { useDemoStore } from "@/store/useDemoStore";
import { useStory } from "./useStory";

const GAP = 16;

/**
 * Bring an element into view: clear of the phone's pinned story bar and sticky header below
 * 1024 px, and inside the phone frame above it. Scrolls only as far as it needs to.
 */
export function reveal(el: HTMLElement) {
  const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches ? "smooth" : "auto";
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
  // A card taller than the room left shows its top, where the time and pay are.
  const by = r.top < topLimit || r.height > bottomLimit - topLimit ? r.top - topLimit : r.bottom > bottomLimit ? r.bottom - bottomLimit : 0;
  if (by) window.scrollBy({ top: by, behavior: smooth });
}

/** Wait for an element matching the selector to render and the story bar to settle, then reveal it. */
export function revealWhenReady(selector: string): () => void {
  let frame = 0;
  let tries = 0;
  const find = () => {
    const el = [...document.querySelectorAll<HTMLElement>(selector)].find((e) => e.offsetParent !== null);
    if (el) reveal(el);
    else if (tries++ < 60) frame = requestAnimationFrame(find);
  };
  // Two frames: one for React to render it, one for the bar's ResizeObserver.
  frame = requestAnimationFrame(() => (frame = requestAnimationFrame(find)));
  return () => cancelAnimationFrame(frame);
}

/** When the story waits for a button, bring that button into view. */
export function StoryScroller() {
  const { target } = useStory();
  const viewerId = useDemoStore((s) => s.viewerWorkerId);
  const key = target ? `${target.action}:${target.shiftId}:${viewerId}` : null;

  useEffect(() => {
    if (!key) return;
    return revealWhenReady("[data-story-target]");
  }, [key]);

  return null;
}
