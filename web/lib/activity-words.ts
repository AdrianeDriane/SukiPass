import { formatNumber } from "./format";
import type { Earned } from "./give-preview";
import type { Activity, Count } from "./types";

// Words for a saved Visit or Redeem from the activity log: Counter mode's toast and the dashboard's
// feed. Each caller says how to name a Stamp goal, an Item or a Reward from its id.

/** What a Visit earned: "+1 Balik-Balik", "+2 Latte Lover", "+12 pts". */
export const visitEarned = (visit: Extract<Activity, { kind: "visit" }>, goalName: (id: string) => string): Earned[] => [
  ...Object.entries(visit.stampsAdded).map(([id, n]) => ({ key: id, label: `+${n} ${goalName(id)}` })),
  ...(visit.pointsAdded ? [{ key: "points", label: `+${formatNumber(visit.pointsAdded)} pts` }] : []),
];

/** Items or Rewards with how many of each: "2 × Iced Latte, Ensaymada". */
export const countedNames = (counts: Count[], name: (id: string) => string) =>
  counts.map(({ id, qty }) => (qty > 1 ? `${qty} × ${name(id)}` : name(id))).join(", ");
