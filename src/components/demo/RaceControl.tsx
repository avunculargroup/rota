"use client";
import { useId } from "react";
import { demoStore, useDemoStore } from "@/store/useDemoStore";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { useRaceShift } from "./useRaceShift";
import { useStory } from "./useStory";

/** "Someone else takes a shift first", with a line on what it does. The same on desktop and phone. */
export function RaceControl({ className, buttonClassName }: { className?: string; buttonClassName?: string }) {
  const helpId = useId();
  const race = useRaceShift();
  const { started } = useStory();
  const viewer = useDemoStore((s) => s.seed.workers.find((w) => w.id === s.viewerWorkerId)!);
  const help = started
    ? "Off while the story plays, so it doesn't change the story."
    : race
      ? "Another worker accepts your first open offer, so you can see a shift you missed."
      : `No one else can take ${viewer.firstName}’s open offers right now.`;
  return (
    <div className={className}>
      <Button
        className={buttonClassName}
        disabled={started || !race}
        aria-describedby={helpId}
        onClick={() => race && demoStore.getState().simulateOtherAccept(race)}
      >
        Someone else takes a shift first
      </Button>
      <p id={helpId} className={cn("mt-1 text-meta text-muted")}>
        {help}
      </p>
    </div>
  );
}
