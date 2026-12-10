"use client";

import type { Options } from "qr-code-styling";
import { useEffect, useRef } from "react";
import { assetUrl } from "@/lib/api";
import { INK, WHITE, contrast } from "@/lib/color";

type BrandQrProps = {
  /** What the QR encodes. */
  data: string;
  /** The Business's color. */
  color: string;
  /** The Business's logo path, shown in the middle. */
  logo: string | null;
  /** Size in pixels. It shrinks to fit a narrower box. */
  size: number;
  label: string;
};

/**
 * A QR in a Business's brand, made with qr-code-styling: rounded dots in the Business's color on
 * white, with its logo in the middle. A color too pale to scan on white falls back to ink. Shared by
 * the Join QR and, later, the Card QR.
 */
export function BrandQr({ data, color, logo, size, label }: BrandQrProps) {
  const box = useRef<HTMLDivElement>(null);
  const dotColor = contrast(color, WHITE) >= 3 ? color : INK;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let cancelled = false;
    // qr-code-styling touches the DOM when it loads, so it only ever loads in the browser.
    import("qr-code-styling")
      .then(async ({ default: QRCodeStyling }) => {
        if (cancelled) return;
        const options: Options = {
          type: "svg",
          width: size,
          height: size,
          data,
          margin: 0,
          qrOptions: { errorCorrectionLevel: "H" },
          dotsOptions: { type: "rounded", color: dotColor },
          cornersSquareOptions: { type: "extra-rounded", color: dotColor },
          cornersDotOptions: { type: "dot", color: dotColor },
          backgroundOptions: { color: WHITE },
        };
        // The plain QR shows at once. The logo comes over the network, which on a slow hotspot can
        // take seconds, and qr-code-styling draws nothing until its image has loaded.
        new QRCodeStyling(options).append(el);
        if (!logo) return;

        // Draw the logo version off the page, and swap it in only once it's complete.
        const branded = new QRCodeStyling({
          ...options,
          image: assetUrl(logo),
          imageOptions: { crossOrigin: "anonymous", hideBackgroundDots: true, imageSize: 0.32, margin: 6 },
        });
        const offPage = document.createElement("div");
        branded.append(offPage);
        await branded.getRawData("svg"); // resolves when the drawing is done
        if (!cancelled) el.replaceChildren(...offPage.childNodes);
      })
      .catch(() => undefined); // A logo that won't load leaves the plain QR, which still scans.
    return () => {
      cancelled = true;
      el.replaceChildren();
    };
  }, [data, dotColor, logo, size]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={label}
      className="aspect-square w-full [&>svg]:h-auto [&>svg]:w-full"
      style={{ maxWidth: size }}
    />
  );
}
