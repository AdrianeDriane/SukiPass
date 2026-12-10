import { assetUrl } from "@/lib/api";
import { textOn } from "@/lib/color";
import { formatNumber, initials } from "@/lib/format";
import { nearestRewardLine, oneStampAway } from "@/lib/rewards";
import type { CardShape } from "@/lib/types";
import { CheckIcon, GiftIcon } from "./icons";

export type CardGoal = { id: string; name: string; count: number; fill: number };

export type CardProps = {
  business: { name: string; logo: string | null; color: string; shopType?: string | null };
  goals: CardGoal[];
  /** The Points balance, or null when the Program has Points off. */
  points: number | null;
  /** The faded, dashed Card a Member sees before they add it to their Wallet. */
  preview?: boolean;
  /** A Reward is ready: a tilted READY stamp on the corner. */
  ready?: boolean;
  /** "Isang stamp na lang!": a Stamp goal is one Stamp away. */
  callout?: boolean;
  /** The line along the bottom: the nearest Reward, or what's ready. */
  footer?: string;
  className?: string;
};

// Two rows of Stamps for every allowed fill: 6, 8, 10 or 12.
const COLUMNS: Record<number, number> = { 6: 3, 8: 4, 10: 5, 12: 6 };

/**
 * A Member's Card at one Business: filled edge to edge in the Business's color, with ink or white
 * text (whichever contrasts more) and the ink outline. The one Card component, used by the Wallet,
 * the Business page, Counter mode, onboarding and the landing page.
 */
export function Card({ business, goals, points, preview = false, ready = false, callout = false, footer, className = "" }: CardProps) {
  const text = textOn(business.color);
  return (
    <div
      className={`relative flex min-h-[372px] flex-col rounded-card border-[2.5px] border-ink px-4 py-[18px] ${
        preview ? "border-dashed opacity-60" : "shadow-sticker"
      } ${className}`}
      style={{ background: business.color, color: text }}
    >
      {ready && <span className="ready-stamp absolute -top-3.5 -right-2 z-[2]">READY</span>}

      <div className="flex items-center gap-3">
        <LogoBadge name={business.name} logo={business.logo} color={business.color} text={text} />
        <div className="min-w-0">
          <b className="block font-display text-[25px] leading-[1.05] font-bold">{business.name}</b>
          {business.shopType && <span className="text-[14.5px] font-bold opacity-85">{business.shopType}</span>}
        </div>
      </div>

      {goals.map((goal) => (
        <GoalRow key={goal.id} goal={goal} color={business.color} text={text} />
      ))}

      {points !== null && (
        <div className="mt-4 flex items-baseline gap-2">
          <b className="font-display text-[52px] leading-none font-bold">{formatNumber(points)}</b>
          <span className="text-lg font-bold">pts</span>
        </div>
      )}

      {callout && <span className="callout mt-3.5 self-start">Isang stamp na lang!</span>}

      {footer && <p className="mt-auto pt-3.5 text-[15px] font-bold">{footer}</p>}
    </div>
  );
}

/** A Member's Card as the API returns it: READY when a Reward is ready, and the nearest-Reward line. */
export function MemberCard({ card, className }: { card: CardShape; className?: string }) {
  return (
    <Card
      business={card.business}
      goals={card.goals}
      points={card.points}
      ready={card.rewards.some((r) => r.ready)}
      callout={oneStampAway(card)}
      footer={nearestRewardLine(card)}
      className={className}
    />
  );
}

export function LogoBadge({
  name,
  logo,
  color,
  text,
  size = 56,
  outline = text,
}: {
  name: string;
  logo: string | null;
  color: string;
  text: string;
  size?: number;
  /** The ring's color: the Card's text color on the Card, ink off it. */
  outline?: string;
}) {
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full border-[2.5px]"
      style={{ width: size, height: size, borderColor: outline, background: logo ? "#FFFFFF" : text, color }}
    >
      {logo ? (
        // Logos come from the API's /uploads, so next/image's optimiser isn't worth it here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={assetUrl(logo)} alt="" className="size-full object-contain" />
      ) : (
        <span className="font-display font-bold" style={{ fontSize: Math.round(size * 0.36) }}>
          {initials(name)}
        </span>
      )}
    </span>
  );
}

function GoalRow({ goal, color, text }: { goal: CardGoal; color: string; text: string }) {
  const shown = Math.min(goal.count, goal.fill);
  return (
    <div>
      <div className="mt-3.5 mb-[9px] flex items-baseline justify-between font-display text-[17px] font-semibold">
        <span>{goal.name}</span>
        <span>
          {shown}/{goal.fill}
        </span>
      </div>
      <div
        className="grid justify-items-center gap-y-2.5"
        style={{ gridTemplateColumns: `repeat(${COLUMNS[goal.fill] ?? 5}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: goal.fill }, (_, i) =>
          i < shown ? (
            // A filled Stamp: a solid circle in the text color with a check in the Card color.
            <span key={i} className="grid size-[34px] place-items-center rounded-full" style={{ background: text }}>
              <CheckIcon color={color} />
            </span>
          ) : (
            // An empty slot: a dashed circle. The last one shows the Reward's gift.
            <span key={i} className="grid size-[34px] place-items-center rounded-full border-2 border-dashed border-current">
              {i === goal.fill - 1 && <GiftIcon color={text} />}
            </span>
          ),
        )}
      </div>
    </div>
  );
}
