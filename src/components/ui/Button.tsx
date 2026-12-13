import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

type Variant = "primary" | "secondary" | "quiet" | "ink";

const variants: Record<Variant, string> = {
  primary: "bg-accent border-accent text-accent-ink",
  secondary: "bg-surface border-line-strong text-ink",
  quiet: "bg-transparent border-transparent text-accent px-3",
  ink: "bg-ink border-ink text-surface",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean };

/** Pill button, at least 44 px each way. One primary per card or sheet. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", block, className, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex min-h-tap min-w-tap items-center justify-center gap-2 rounded-pill border-[1.5px] px-6 text-body font-semibold",
        "cursor-pointer disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-sunk disabled:text-muted",
        variants[variant],
        block && "w-full",
        className,
      )}
      {...props}
    />
  );
});
