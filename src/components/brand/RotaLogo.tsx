// Rota brand mark and lockup. Inline SVG, no font or network dependency.
// Colours match the Rota design system tokens (accent #2F55D4, ink #1C1F23).
// If your app exposes them as CSS variables, pass e.g. accent="var(--accent)".

type MarkProps = {
  size?: number;
  /** "tile": white glyph on an accent square (default). "glyph": accent glyph, no tile. */
  variant?: "tile" | "glyph";
  accent?: string;
  title?: string;
  className?: string;
};

export function RotaMark({
  size = 32,
  variant = "tile",
  accent = "#2F55D4",
  title,
  className,
}: MarkProps) {
  const fg = variant === "tile" ? "#FFFFFF" : accent;
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {variant === "tile" && <rect width="64" height="64" rx="15" fill={accent} />}
      <rect x="11" y="12" width="30" height="11" rx="5.5" fill={fg}/>
      <rect x="25.75" y="28.75" width="26.5" height="7.5" rx="3.75" fill="none" stroke={fg} strokeWidth="3.5"/>
      <rect x="11" y="42" width="22" height="11" rx="5.5" fill={fg}/>
    </svg>
  );
}

type LogoProps = {
  /** Height of the mark in px; the wordmark scales with it. */
  height?: number;
  accent?: string;
  /** Wordmark colour. Defaults to currentColor so it follows the text colour. */
  ink?: string;
  className?: string;
};

/** Mark + "Rota" wordmark (Inter Bold, outlined to a path). */
export function RotaLogo({ height = 32, accent = "#2F55D4", ink = "currentColor", className }: LogoProps) {
  return (
    <svg
      viewBox="0 0 180.8 64"
      height={height}
      width={(height * 180.8) / 64}
      className={className}
      role="img"
      aria-label="Rota"
      focusable="false"
    >
      <rect width="64" height="64" rx="15" fill={accent} />
      <rect x="11" y="12" width="30" height="11" rx="5.5" fill="#FFFFFF"/>
      <rect x="25.75" y="28.75" width="26.5" height="7.5" rx="3.75" fill="none" stroke="#FFFFFF" strokeWidth="3.5"/>
      <rect x="11" y="42" width="22" height="11" rx="5.5" fill="#FFFFFF"/>
      <g transform="translate(80 49.000) scale(0.02282)">
        <path fill={ink} d="M135 0V-1490H716Q886 -1490 1005.0 -1430.0Q1124 -1370 1186.5 -1261.0Q1249 -1152 1249 -1005Q1249 -858 1185.5 -751.5Q1122 -645 1001.5 -588.5Q881 -532 709 -532H315V-779H660Q754 -779 814.0 -804.5Q874 -830 904.0 -880.5Q934 -931 934 -1005Q934 -1081 904.0 -1132.5Q874 -1184 813.5 -1211.0Q753 -1238 659 -1238H440V0ZM964 0 601 -678H932L1302 0ZM1932.04 22Q1764.04 22 1641.04 -50.5Q1518.04 -123 1451.54 -252.5Q1385.04 -382 1385.04 -554Q1385.04 -728 1451.54 -857.5Q1518.04 -987 1641.04 -1059.5Q1764.04 -1132 1932.04 -1132Q2101.04 -1132 2223.54 -1059.5Q2346.04 -987 2412.54 -857.5Q2479.04 -728 2479.04 -554Q2479.04 -382 2412.54 -252.5Q2346.04 -123 2223.54 -50.5Q2101.04 22 1932.04 22ZM1932.04 -214Q2012.04 -214 2066.04 -258.5Q2120.04 -303 2147.04 -380.5Q2174.04 -458 2174.04 -555Q2174.04 -654 2147.04 -731.0Q2120.04 -808 2066.04 -852.0Q2012.04 -896 1932.04 -896Q1852.04 -896 1798.54 -852.0Q1745.04 -808 1718.04 -731.0Q1691.04 -654 1691.04 -555Q1691.04 -458 1718.04 -380.5Q1745.04 -303 1798.54 -258.5Q1852.04 -214 1932.04 -214ZM3202.08 -1118V-889H2539.08V-1118ZM2693.08 -1384H2993.08V-327Q2993.08 -274 3016.58 -248.5Q3040.08 -223 3095.08 -223Q3112.08 -223 3143.08 -227.5Q3174.08 -232 3190.08 -236L3233.08 -11Q3183.08 4 3133.58 10.0Q3084.08 16 3039.08 16Q2871.08 16 2782.08 -66.0Q2693.08 -148 2693.08 -301ZM3668.12 22Q3562.12 22 3477.62 -15.5Q3393.12 -53 3344.62 -127.5Q3296.12 -202 3296.12 -313Q3296.12 -406 3330.62 -469.0Q3365.12 -532 3424.62 -570.0Q3484.12 -608 3559.62 -628.0Q3635.12 -648 3718.12 -656Q3815.12 -666 3874.62 -674.5Q3934.12 -683 3961.62 -701.5Q3989.12 -720 3989.12 -756V-761Q3989.12 -809 3969.12 -842.0Q3949.12 -875 3909.62 -892.5Q3870.12 -910 3814.12 -910Q3756.12 -910 3713.12 -892.5Q3670.12 -875 3643.12 -846.0Q3616.12 -817 3603.12 -781L3328.12 -826Q3357.12 -924 3424.12 -992.0Q3491.12 -1060 3590.62 -1096.0Q3690.12 -1132 3815.12 -1132Q3905.12 -1132 3990.12 -1110.5Q4075.12 -1089 4142.62 -1044.0Q4210.12 -999 4249.62 -926.5Q4289.12 -854 4289.12 -753V0H4005.12V-155H3995.12Q3968.12 -103 3923.12 -63.5Q3878.12 -24 3814.62 -1.0Q3751.12 22 3668.12 22ZM3753.12 -189Q3824.12 -189 3877.62 -217.0Q3931.12 -245 3961.12 -293.0Q3991.12 -341 3991.12 -400V-521Q3978.12 -511 3951.12 -503.0Q3924.12 -495 3891.12 -489.0Q3858.12 -483 3826.12 -478.0Q3794.12 -473 3769.12 -470Q3714.12 -462 3672.12 -444.0Q3630.12 -426 3607.12 -396.5Q3584.12 -367 3584.12 -321Q3584.12 -278 3606.12 -248.5Q3628.12 -219 3666.12 -204.0Q3704.12 -189 3753.12 -189Z" />
      </g>
    </svg>
  );
}
