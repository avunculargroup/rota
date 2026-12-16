"use client";
import type { FeedItem } from "@/domain/selectors";
import type { ISODateTime } from "@/domain/types";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { CloseIcon } from "../ui/icons";
import { dayHeading, pay, sentence, timeRange } from "./format";
import { Sheet, SheetClose, SheetDescription, SheetTitle } from "./Sheet";

type Props = {
  item: FeedItem | null;
  now: ISODateTime;
  breakLine: string | null;
  alsoOn: string[];
  storyTarget?: boolean;
  held?: boolean; // the story's shift before the presenter's turn
  onClose: () => void;
  onAccept: () => void;
  onDecline: () => void;
};

const joinNames = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

/** The details sheet: everything about one shift, with Decline and Accept at the bottom. */
export function OfferDetail({ item, now, breakLine, alsoOn, storyTarget, held, onClose, onAccept, onDecline }: Props) {
  if (!item) return null;
  const { shift, site, role, source, reason, travelMinutes } = item;
  const rows: [string, string][] = [
    ["Where", [site.name, travelMinutes != null ? `about ${travelMinutes} min by car` : null].filter(Boolean).join(" · ")],
    ...(site.travelNote ? ([["Getting there", site.travelNote]] as [string, string][]) : []),
    ...(breakLine ? ([["Break", breakLine]] as [string, string][]) : []),
    ...(alsoOn.length ? ([["Also on", joinNames(alsoOn)]] as [string, string][]) : []),
    ...(shift.managerNote ? ([["From the manager", shift.managerNote]] as [string, string][]) : []),
  ];
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-meta text-muted">{dayHeading(shift.start, now)}</p>
          <SheetTitle className="text-[32px] leading-10 font-bold">{timeRange(shift)}</SheetTitle>
          <p className="text-body font-semibold">{pay(shift)}</p>
        </div>
        <SheetClose asChild>
          <button
            type="button"
            aria-label="Close"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-surface-sunk text-ink"
          >
            <CloseIcon size={18} />
          </button>
        </SheetClose>
      </div>
      <div className="mt-4 flex gap-2">
        <Chip tone={source === "team" ? "team" : "neutral"}>{source === "team" ? "Your team" : "Marketplace"}</Chip>
        <Chip>{role.name}</Chip>
      </div>
      {reason && (
        <SheetDescription asChild>
          <div className="mt-4 rounded-md bg-accent-soft px-4 py-3">
            <p className="text-label text-accent uppercase">Why you're seeing this</p>
            <p className="mt-1 text-body">{sentence(reason)}</p>
          </div>
        </SheetDescription>
      )}
      <dl className="mt-4 flex flex-col">
        {rows.map(([term, value], i) => (
          <div key={term} className={i === 0 ? "py-3" : "border-t border-line py-3"}>
            <dt className="text-meta font-semibold text-muted">{term}</dt>
            <dd className="text-body">{value}</dd>
          </div>
        ))}
      </dl>
      {held && <p className="mt-6 text-meta text-muted">You&rsquo;ll take this one at step 6 of the story.</p>}
      <div className={held ? "mt-3 grid grid-cols-2 gap-3" : "mt-6 grid grid-cols-2 gap-3"}>
        <Button onClick={onDecline} disabled={held}>Decline</Button>
        <Button variant="primary" onClick={onAccept} disabled={held} className={storyTarget ? "story-target" : undefined}>
          Accept
        </Button>
      </div>
    </Sheet>
  );
}
