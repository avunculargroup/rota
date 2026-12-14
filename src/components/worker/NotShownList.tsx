"use client";
import { useId, useState } from "react";
import { formatDay } from "@/domain/clock";
import type { NotShownItem } from "@/domain/selectors";
import { cn } from "../ui/cn";
import { ChevronDownIcon } from "../ui/icons";
import { sentence, timeRange } from "./format";

/** Collapsed by default: each hidden shift with the rule that hid it, in plain words. */
export function NotShownList({ items, onAvailability }: { items: NotShownItem[]; onAvailability: () => void }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section className="mt-6">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-tap w-full cursor-pointer items-center justify-between rounded-sm px-1 text-left text-body font-semibold"
        >
          Not shown to you ({items.length})
          <ChevronDownIcon className={cn("shrink-0 motion-safe:transition-transform", open && "rotate-180")} />
        </button>
      </h3>
      {open && (
        <div id={id} className="mt-2">
          <ul aria-label="Not shown to you" className="flex flex-col gap-2">
            {items.map(({ shift, site, role, rule, reason }) => (
              <li key={shift.id} className="flex flex-col gap-1 rounded-md border border-line bg-surface p-4">
                <span className="text-body font-bold">
                  {formatDay(shift.start)} · {timeRange(shift)}
                </span>
                <span className="text-meta text-muted">
                  {site.name} · {role.name}
                </span>
                <span className="text-body">{sentence(reason)}</span>
                {rule === "availability" && (
                  <button
                    type="button"
                    onClick={onAvailability}
                    className="min-h-tap cursor-pointer self-start text-body font-semibold text-accent underline underline-offset-[3px]"
                  >
                    Change availability
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-3 px-1 text-meta text-muted">Think one of these is wrong? Let your manager know.</p>
        </div>
      )}
    </section>
  );
}
