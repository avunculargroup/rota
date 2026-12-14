"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { createContext, useContext, useRef } from "react";
import { cn } from "../ui/cn";

/** The phone's screen element, so sheets open inside the phone rather than over the whole page. */
export const PhoneScreenContext = createContext<HTMLElement | null>(null);

type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  className?: string;
  "aria-describedby"?: string;
};

/** A bottom sheet inside the phone: Radix Dialog for focus handling and labels. */
export function Sheet({ open, onOpenChange, children, className, ...rest }: SheetProps) {
  const container = useContext(PhoneScreenContext);
  // Sheets open from state, not a Radix Trigger, so remember what had focus and hand it back on close.
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  if (open !== wasOpen.current) {
    if (open && typeof document !== "undefined") opener.current = document.activeElement as HTMLElement | null;
    wasOpen.current = open;
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="absolute inset-0 z-20 bg-ink/50 motion-safe:animate-[fade-in_150ms_ease-out]" />
        <Dialog.Content
          {...rest}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (opener.current?.isConnected) opener.current.focus();
          }}
          className={cn(
            "absolute inset-x-0 bottom-0 z-30 flex max-h-[92%] flex-col overflow-y-auto rounded-t-lg bg-surface px-5 pt-3 pb-6 shadow-sheet",
            "focus:outline-none motion-safe:animate-[sheet-up_200ms_ease-out]",
            className,
          )}
        >
          <div aria-hidden className="mx-auto mb-4 h-1 w-10 shrink-0 rounded-pill bg-line" />
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const SheetTitle = Dialog.Title;
export const SheetDescription = Dialog.Description;
export const SheetClose = Dialog.Close;
