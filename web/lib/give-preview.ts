import { formatNumber } from "./format";
import type { Program } from "./types";

// Counter mode's live preview before Confirm: the one place the web app does rules maths. The API
// does the same sums again when it saves the Visit, and its answer is the one that counts.

/** An Item or Reward id → how many times its button was tapped. */
export type Taps = Record<string, number>;

/** One part of a Give's earnings: a Stamp goal's name and its Stamps, or the Points. */
export type Earned = { key: string; label: string };

/**
 * What a Give of this order earns: +1 on each every-Visit Stamp goal, +1 on each chosen-Items Stamp
 * goal per unit of its Items, and with Points on, each Item's Point value times its quantity. Empty
 * when it earns nothing, which the API would refuse.
 */
export function givePreview(program: Program, order: Taps): Earned[] {
  const qty = (itemId: string) => order[itemId] ?? 0;
  const earned: Earned[] = [];
  for (const goal of program.stampGoals) {
    const n = goal.earnedBy === "visit" ? 1 : goal.itemIds.reduce((sum, id) => sum + qty(id), 0);
    if (n > 0) earned.push({ key: goal.id, label: `+${n} ${goal.name}` });
  }
  if (program.pointsOn) {
    const points = program.items.reduce((sum, item) => sum + (item.points ?? 0) * qty(item.id), 0);
    if (points > 0) earned.push({ key: "points", label: `+${formatNumber(points)} pts` });
  }
  return earned;
}

/** "+1 Balik-Balik · +2 Latte Lover · +12 pts" */
export const earnedLine = (earned: Earned[]) => earned.map((e) => e.label).join(" · ");

/** What one Item earns, for its button: "+5 pts", "Latte Lover Stamp". */
export function itemEarns(program: Program, itemId: string): string[] {
  const item = program.items.find((i) => i.id === itemId);
  return [
    ...(program.pointsOn && item?.points ? [`+${formatNumber(item.points)} pts`] : []),
    ...program.stampGoals.filter((g) => g.earnedBy === "items" && g.itemIds.includes(itemId)).map((g) => `${g.name} Stamp`),
  ];
}

/**
 * A Program with only every-Visit Stamp goals and no Points to earn: one big Give Stamp button, as no
 * Item would change what a Visit earns.
 */
export const givesStampOnly = (program: Program) =>
  program.stampGoals.length > 0 &&
  program.stampGoals.every((g) => g.earnedBy === "visit") &&
  !(program.pointsOn && program.items.some((item) => item.points));
