"use client";

import { useEffect, useState } from "react";
import { BrandQr } from "./brand-qr";
import { LogoBadge } from "./card";
import { textOn } from "@/lib/color";
import { formatMemberCode } from "@/lib/format";
import type { CardShape } from "@/lib/types";

/** How long the flip back and fade take before the Card QR is gone (the prototype's 0.55s and 0.25s + 0.4s). */
const CLOSE_MS = 650;

/**
 * The Card QR: the Card flips over and grows to fill the screen. Its white back carries the Member's
 * 6-digit code as a QR in the Business's brand, written out underneath for typing. A tap anywhere
 * closes it.
 */
export function CardQr({ business, code, onClose }: { business: CardShape["business"]; code: string; onClose: () => void }) {
  const [closing, setClosing] = useState(false);
  const text = textOn(business.color);

  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(onClose, CLOSE_MS);
    return () => clearTimeout(timer);
  }, [closing, onClose]);

  return (
    <div
      className="card-qr"
      data-closing={closing || undefined}
      role="dialog"
      aria-modal
      aria-label={`Your ${business.name} Card QR`}
      onClick={() => setClosing(true)}
    >
      <div className="card-qr-flip">
        <div className="card-qr-face card-qr-front" style={{ background: business.color, color: text }}>
          <LogoBadge name={business.name} logo={business.logo} color={business.color} text={text} size={96} />
          <b className="font-display text-[30px] font-bold">{business.name}</b>
        </div>

        <div className="card-qr-face bg-surface">
          <div
            className="flex items-center gap-2.5 rounded-full py-2 pr-3.5 pl-2 font-display text-[19px] font-semibold"
            style={{ background: business.color, color: text }}
          >
            <LogoBadge name={business.name} logo={business.logo} color={business.color} text={text} size={32} />
            {business.name}
          </div>
          <div className="w-full max-w-[270px]">
            <BrandQr data={code} color={business.color} logo={business.logo} size={270} label={`Card QR for code ${formatMemberCode(code)}`} />
          </div>
          <div className="font-display text-[40px] font-bold tracking-[.08em]">{formatMemberCode(code)}</div>
          <p className="text-[15px] font-bold text-muted">Show this at the counter</p>
          <p className="flex items-center text-[15px] font-bold">
            <i className="pulse-dot" />
            Waiting for the counter…
          </p>
        </div>
      </div>
    </div>
  );
}
