// A Business's color fills its whole Card; text and Stamps on it use ink or white, whichever
// contrasts more (WCAG). From brand/README.md. Expects "#RRGGBB".
export const INK = "#1E2347";
export const WHITE = "#FFFFFF";

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function textOn(cardColor: string): string {
  return contrast(cardColor, INK) >= contrast(cardColor, WHITE) ? INK : WHITE;
}

/** "#C8323C", 0.15 → "rgba(200,50,60,0.15)" */
export function tint(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
}
