import { cn } from "./cn";
import { FilledIcon, OfferedIcon, OpenIcon, RiskIcon } from "./icons";

export type BoardStatus = "open" | "offered" | "at_risk" | "filled";

/** Icon, word and colour for each board status: never colour alone. */
export const STATUS: Record<BoardStatus, { word: string; Icon: typeof OpenIcon; text: string; soft: string }> = {
  at_risk: { word: "At risk", Icon: RiskIcon, text: "text-status-risk", soft: "bg-status-risk-soft" },
  open: { word: "Open", Icon: OpenIcon, text: "text-status-open", soft: "bg-surface-sunk" },
  offered: { word: "Offered", Icon: OfferedIcon, text: "text-status-offered", soft: "bg-accent-soft" },
  filled: { word: "Filled", Icon: FilledIcon, text: "text-status-filled", soft: "bg-status-filled-soft" },
};

export function StatusBadge({ status, children }: { status: BoardStatus; children?: React.ReactNode }) {
  const { word, Icon, text, soft } = STATUS[status];
  return (
    <span className={cn("inline-flex h-[26px] items-center gap-1 self-start rounded-sm pr-[10px] pl-2 text-chip", text, soft)}>
      <Icon />
      {children ?? word}
    </span>
  );
}
