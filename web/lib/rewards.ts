import { formatNumber } from "./format";
import type { CardReward, CardShape } from "./types";

// Words for the Card shape's Rewards. The API has already done the maths (have, need, ready); these
// only turn it into the lines the phone shows.

/** "3 more Stamps", "1 more Stamp" or "15 pts to go". */
export function toGo(reward: CardReward): string {
  if (reward.kind === "points") return `${formatNumber(reward.need)} pts to go`;
  return `${reward.need} more Stamp${reward.need === 1 ? "" : "s"}`;
}

/** How full a Reward's progress ring is, from 0 to 1. */
export const progress = (reward: CardReward) => Math.min(1, reward.have / reward.cost);

/** The names of the Rewards ready now, each once (a Stamp goal and a Points Reward can share one). */
export const readyNames = (card: CardShape) => [...new Set(card.rewards.filter((r) => r.ready).map((r) => r.name))];

/** The Card's bottom line: "Ready: Libreng gupit, ₱50 off", or the nearest Reward, "8 pts to go → Free ensaymada". */
export function nearestRewardLine(card: CardShape): string {
  const ready = readyNames(card);
  if (ready.length) return `Ready: ${ready.join(", ")}`;
  const nearest = card.rewards.reduce<CardReward | null>((best, r) => (!best || progress(r) > progress(best) ? r : best), null);
  return nearest ? `${toGo(nearest)} → ${nearest.name}` : "";
}

/** "Isang stamp na lang!" shows when a Stamp goal is one Stamp from its Reward. */
export const oneStampAway = (card: CardShape) => card.rewards.some((r) => r.kind === "stamps" && r.need === 1);
