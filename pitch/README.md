# HackPitch deck

The slides that bookend the live demo. How to present them is in [DEMO-DAY.md](../DEMO-DAY.md), section 4.

| File | What it is |
| --- | --- |
| `SukiPass-pitch.pptx` | The deck, with speaker notes on every slide. Needs the fonts below. |
| `SukiPass-pitch.pdf` | The same slides with the fonts built in. It works on any computer, without notes. |
| `build-deck.mjs` | Builds the `.pptx`: `npm run pitch` |
| `export-pdf.ps1` | Exports the PDF with PowerPoint: `npm run pitch:pdf` |
| `SOURCES.md` | Where every market figure comes from |
| `screenshots/` | Real screens from the app, captured from a local build with the seeded data |
| `assets/` | Icons (Phosphor), the SukiPass mark and the Business logos, as PNGs |
| `fonts/` | Fredoka and Quicksand, under the SIL Open Font License |

## Slides

1. **Title:** SukiPass, HackPitch
2. **Problem:** a drawer full of paper stamp cards
3. **Market:** small shops run the Philippines, with sources
4. **What SukiPass is:** one Wallet, every shop's own Card
5. **Live demo:** stays on the projector for the whole demo
6. **Pricing:** Libre, Negosyo, Asenso
7. **Close:** *Bawat balik, may stamp.*, what's next, thank you
8. **Backup:** a divider, then slides 9–13 with screenshots of demo beats 2–6. The pitch stops at slide 7, so the audience never sees these unless the demo fails.

## Fonts

The `.pptx` uses Fredoka and Quicksand. On any PC that opens it, install the five `.ttf` files in `fonts/` first: select them, right-click, then **Install**. Without them, PowerPoint swaps in another font and the slides lose their look. The PDF doesn't need them.

## Rebuild

```sh
npm run pitch        # build-deck.mjs → SukiPass-pitch.pptx
npm run pitch:pdf    # PowerPoint → SukiPass-pitch.pdf (Windows, with the fonts installed)
```
