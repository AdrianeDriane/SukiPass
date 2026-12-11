"use client";

import { LogoBadge } from "./card";
import { textOn } from "@/lib/color";
import type { CardShape } from "@/lib/types";

/** How long the takeover takes to wipe away (the prototype's 0.5s wipe, less a beat). */
export const TAKEOVER_OUT_MS = 480;
/** REDEEMED slams in, then holds this long before the takeover wipes away. */
export const REDEEMED_HOLD_MS = 1600;

/** How many pieces of confetti fall, as in the prototype. */
const CONFETTI_PIECES = 36;

/**
 * Reward ready: a full-screen takeover in the Business's color that wipes in from the middle, with
 * its logo, "{Reward name}! Reward ready", the Business name and confetti. A giant tilted READY stamp
 * slams in a second later and shakes the screen. A Redeem slams REDEEMED over it before it wipes away.
 * It stays until then, or a tap.
 */
export function RewardTakeover({
  business,
  reward,
  redeemed,
  leaving,
  onTap,
}: {
  business: CardShape["business"];
  /** The Reward's name, for the headline "{Reward name}!". */
  reward: string;
  redeemed: boolean;
  leaving: boolean;
  onTap: () => void;
}) {
  const text = textOn(business.color);
  return (
    <div
      className="takeover"
      data-out={leaving || undefined}
      style={{ background: business.color, color: text }}
      role="dialog"
      aria-modal
      aria-label={`${reward}! Reward ready at ${business.name}`}
      onClick={onTap}
    >
      <Confetti color={business.color} />
      <LogoBadge name={business.name} logo={business.logo} color={business.color} text={text} size={70} />
      <h2 className="takeover-title">{reward}!</h2>
      <p className="takeover-sub">
        <b>Reward ready</b>
        {business.name}
      </p>
      <div className="relative mt-[34px]">
        <div className="big-stamp">READY</div>
        {redeemed && <div className="big-stamp big-stamp-redeemed">REDEEMED</div>}
      </div>
      <small className="takeover-foot">Show this at the counter</small>
    </div>
  );
}

/**
 * Confetti in SukiPass's mango and dagat, white, the Business's own color and the prototype's coral
 * (confetti only), falling once.
 */
function Confetti({ color }: { color: string }) {
  const colors = ["var(--color-primary)", "var(--color-accent)", "var(--color-surface)", color, "#FF7E6B"];
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: CONFETTI_PIECES }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: `${(i * 29 + 7) % 100}%`,
              background: colors[i % colors.length],
              animationDuration: `${1700 + ((i * 137) % 1300)}ms`,
              animationDelay: `${(i * 53) % 700}ms`,
              "--spin": `${(i % 2 ? 1 : -1) * (300 + ((i * 41) % 400))}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
