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

// Status marks: an open ring, an arrow, a triangle with a bar, a tick.
export const OpenIcon = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><circle cx="8" cy="8" r="5.5" /></svg>
);
export const OfferedIcon = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" /></svg>
);
export const RiskIcon = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><path d="M8 2.5 14 13H2Z" /><path d="M8 6.5v3M8 11.4v.1" /></svg>
);
export const FilledIcon = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><path d="m3 8.5 3 3 7-7" /></svg>
);

export const BellIcon = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}><path d="M8 2.5a4 4 0 0 0-4 4V9l-1.5 2.5h11L12 9V6.5a4 4 0 0 0-4-4ZM6.5 13.5a1.5 1.5 0 0 0 3 0" /></svg>
);
export const ChevronRightIcon = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}><path d="m6 3.5 4.5 4.5L6 12.5" /></svg>
);
export const ChevronDownIcon = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}><path d="m3.5 6 4.5 4.5L12.5 6" /></svg>
);
export const Spinner = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={`motion-safe:animate-spin ${className ?? ""}`}><path d="M8 2a6 6 0 1 1-6 6" /></svg>
);
