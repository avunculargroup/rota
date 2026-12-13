import { cn } from "./cn";

/** A non-interactive label. Team chips use accent-soft; everything else surface-sunk. */
export function Chip({ tone = "neutral", children }: { tone?: "team" | "neutral"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-[26px] items-center self-start rounded-sm px-[10px] text-chip",
        tone === "team" ? "bg-accent-soft text-accent" : "bg-surface-sunk text-ink",
      )}
    >
      {children}
    </span>
  );
}
