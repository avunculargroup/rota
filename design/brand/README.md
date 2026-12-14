# Rota brand: mark, logo and favicons

Original mark for the Rota open-shifts prototype. It uses the Rota design system's accent (`#2F55D4`) and ink (`#1C1F23`), and the wordmark is Inter Bold outlined to a path, so nothing depends on a font loading.

## The idea

Three shift bars, staggered like a roster timeline. Two are filled; one is still an outline. That open slot is the whole product: an open shift waiting for the right person. It also echoes the app's own status language (an open ring for Open), so the logo and the UI tell the same story.

## In this repo

Already wired into this repo:

| File | What Next.js does with it |
| --- | --- |
| `src/app/favicon.ico` | 16, 32 and 48 px. The 16 px frame is hand-fitted to the pixel grid. |
| `src/app/icon.svg` | Modern browsers use this sharp SVG icon. |
| `src/app/apple-icon.png` | 180 px, square, full bleed (iOS rounds the corners itself). |
| `public/brand/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | Only needed for a web app manifest (snippet below). |
| `public/brand/*.svg` | Mark, glyph (no tile), lockup and wordmark for docs, decks and README. |
| `src/components/brand/RotaLogo.tsx` | `<RotaMark />` and `<RotaLogo />` as inline SVG components. |

Next.js adds the `<link>` tags for the `src/app/` files on its own; no `metadata.icons` needed.

```tsx
import { RotaLogo, RotaMark } from "@/components/brand/RotaLogo";

<RotaLogo height={28} />                 // header lockup, wordmark follows currentColor
<RotaMark size={24} title="Rota" />      // tile mark on its own
<RotaMark size={48} variant="glyph" />   // bars only, for empty states
<RotaMark accent="var(--accent)" />      // use your CSS token if you have one
```

Optional `src/app/manifest.ts`:

```ts
import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rota", short_name: "Rota", start_url: "/", display: "standalone",
    background_color: "#F6F6F3", theme_color: "#2F55D4",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
```

## Usage rules

- Keep at least a quarter of the mark's width clear around it.
- The tile mark is always accent blue with white bars. The glyph is accent on light grounds only.
- Don't recolour the bars individually or fill in the open bar: the outline is the meaning.
- Minimum size: 16 px (use the favicon's hinted frame below 24 px).

`design/brand/source/` holds the source SVGs for the 16 px, apple and maskable renders. It also holds the two directions not taken (`b-filled.svg`, `c-r-monogram.svg`). `rota-logo-directions.png` compares all three.
