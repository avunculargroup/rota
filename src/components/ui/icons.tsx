// Simple geometric marks, 16 px, 2 px stroke, in currentColor. Always beside a word.
type IconProps = { className?: string; size?: number };
const base = (size: number) => ({
  width: size, height: size, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor",
  strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
});

export const CloseIcon = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><path d="M4 4l8 8M12 4l-8 8" /></svg>
);
export const CalendarIcon = ({ className, size = 20 }: IconProps) => (
  <svg {...base(size)} className={className}><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" /><path d="M2.5 7h11M5.5 2v3M10.5 2v3" /></svg>
);
export const CheckIcon = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><path d="M3 8.5l3.2 3L13 4.5" /></svg>
);
