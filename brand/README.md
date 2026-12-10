# SukiPass brand kit: "Selyo"

Direction A, "Selyo" (the sticker stamp), chosen in [Brand kit: logo, palette and type](https://github.com/AdrianeDriane/SukiPass/issues/4).

The look is loud, flat and friendly, like a sheet of stickers. The mark is a smiling postage stamp. Thick ink outlines and hard offset shadows make things feel stuck-on and tappable. SukiPass stays cream and ink, and each Business's own color does the heavy lifting on its Card.

To see it in context (Wallet screen, Card screen, color stress test), open the throwaway prototype on the [`prototype/brand-kit`](https://github.com/AdrianeDriane/SukiPass/tree/prototype/brand-kit/web/prototype/brand-kit) branch: `web/prototype/brand-kit/index.html?variant=A`. The other two directions there were not chosen.

## Files

| File | Use |
| --- | --- |
| `sukipass-mark.svg` | The mark at 33px and up. Pure paths, no fonts. |
| `favicon.svg` | The mark at 32px and below: thicker strokes, no inner frame or cheeks. Use as `web/app/icon.svg`. |
| `sukipass-logo.svg` | Mark plus wordmark on light backgrounds. |
| `sukipass-logo-on-ink.svg` | Mark plus wordmark on ink navy: "Suki" in cream, "Pass" in mango. |
| `app-icon.svg` | Home-screen icon: the mark on a cream rounded square, 512×512. Export 192px and 512px PNGs from it for the web app manifest. |
| `tokens.css` | Tailwind v4 theme: colors, fonts, radii, sticker shadows. |

The two logo SVGs set the wordmark as live Fredoka text (they import the font, so they render when opened directly). In the app, build the logo as a component instead: the mark SVG inline, then "SukiPass" in `font-display font-bold` with `tracking-tight`.

## Palette

| Token | Name | Hex | Use |
| --- | --- | --- | --- |
| `primary` | Mango | `#FFB12B` | SukiPass's own buttons and CTAs (always ink text), the mark |
| `primary-deep` | Ripe mango | `#F28C0F` | Pressed states, mango on mango |
| `accent` | Dagat | `#2BB3C0` | Second color: avatars, tags (ink text) |
| `ink` | Ink navy | `#1E2347` | Text, outlines, hard shadows |
| `paper` | Cream | `#FFF6E5` | App background |
| `surface` | White | `#FFFFFF` | Sheets, the Card QR panel |
| `line` | Sand | `#EBDCC0` | Hairlines, empty Stamp slots |
| `muted` | Dusk | `#5E6283` | Secondary text (5.5:1 on cream) |
| `success` | Calamansi | `#2F9E44` | Stamp landed, Redeemed |
| `error` | Sili | `#E5484D` | Errors, wrong short code |

Mango never carries white text: use ink on it. On `success` and `error` fills, use bold text at 14px or larger. Neither ink nor white reaches 4.5:1 on them.

## Type

- **Display:** [Fredoka](https://fonts.google.com/specimen/Fredoka), weights 600 and 700. Use it for headings, the wordmark, big numbers and buttons.
- **Body:** [Quicksand](https://fonts.google.com/specimen/Quicksand), weights 500, 600 and 700. Don't go below 500: the thinner weights are too faint on phones.
- **₱:** Fredoka has no peso sign. `tokens.css` lists Quicksand second in the display stack, so ₱ falls back to Quicksand's glyph and not a system font. Keep that order.

```tsx
// web/app/layout.tsx
import { Fredoka, Quicksand } from "next/font/google";

const fredoka = Fredoka({ subsets: ["latin", "latin-ext"], weight: ["600", "700"], variable: "--font-fredoka" });
const quicksand = Quicksand({ subsets: ["latin", "latin-ext"], weight: ["500", "600", "700"], variable: "--font-quicksand" });

// <html lang="en" className={`${fredoka.variable} ${quicksand.variable}`}>
```

`latin-ext` is the subset that holds ₱ in Quicksand.

## Style rules

- **Sticker outline:** 2.5px solid ink on Cards, buttons and panels (`border-[2.5px] border-ink`).
- **Hard shadow:** `shadow-sticker` (0 4px 0 ink) on Cards and buttons, `shadow-sticker-lg` on large panels. No soft or blurred shadows.
- **Radius:** `rounded-card` (20px) for Cards, `rounded-button` (16px) for buttons, and fully round for pills and avatars.
- **Mango is SukiPass's voice.** It appears only on SukiPass's own actions and the mark, never as a big background, so it never competes with a Business's color.
- **Playful tilt:** callouts like "Isang stamp na lang!" may rotate about −1°. Cards stay straight.

## A Business's color on its Card

**The Business owns the whole Card.** Its brand color fills the Card edge to edge. Text, Stamps, chips and the logo badge on the Card use ink or white, whichever has more contrast with that color. The 2.5px ink outline keeps even a cream or pastel Card visible on the cream background. SukiPass's chrome stays cream and ink, so a Business that is itself orange still doesn't clash.

```ts
// Ink or white text for a Business's Card color (WCAG contrast). Expects "#RRGGBB".
const INK = "#1E2347";

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function textOn(cardColor: string): string {
  return contrast(cardColor, INK) >= contrast(cardColor, "#FFFFFF") ? INK : "#FFFFFF";
}
```

On the Card, a filled Stamp is a solid circle in the text color with a check in the Card color. An empty slot is a dashed circle in the text color. The last slot shows a gift icon for the Reward.
