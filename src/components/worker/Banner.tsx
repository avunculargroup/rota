"use client";
import type { DemoState } from "@/store/useDemoStore";
import { cn } from "../ui/cn";
import { BellIcon, CloseIcon, RiskIcon } from "../ui/icons";

/** One line for a new batch of offers. Urgent styling only when a shift starts soon. */
export function Banner({ banner, onDismiss }: { banner: DemoState["banner"]; onDismiss: () => void }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {banner && (
        <div
          role="status"
          data-urgent={banner.urgent}
          className={cn(
            "mx-4 mt-3 flex items-center gap-2.5 rounded-md py-1 pr-1 pl-3.5 text-[15px] leading-5",
            banner.urgent ? "bg-status-risk-soft" : "bg-accent-soft",
          )}
        >
          {banner.urgent ? <RiskIcon className="shrink-0 text-status-risk" size={18} /> : <BellIcon className="shrink-0 text-accent" />}
          <span className="flex-1">
            <b className="font-semibold">{banner.text.replace(/ you can take$/, "")}</b> you can take
          </span>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={onDismiss}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-pill text-muted"
          >
            <CloseIcon />
          </button>
        </div>
      )}
    </div>
  );
}
