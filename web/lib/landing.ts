import { formatNumber } from "./format";
import type { Activity, ActivityEntry, CardReward } from "./types";

// A landing: a Give or Redeem from the counter playing on the phone. The motion and timing follow the
// phone prototype's variant D. The API sends each activity with its Card before and after, so these
// only compare the two and schedule the motion; they never do Reward maths.

/** A Give: the first new Stamp slams down this long after the landing starts, then one every STEP. */
const GIVE_BASE_MS = 750;
/** The gap between Stamps slamming down: "about 210 ms apart". */
const STAMP_STEP_MS = 210;
/** A row's count starts ticking up this long after its last new Stamp starts to slam down. */
const COUNT_AFTER_STAMP_MS = 250;
/** The Points start counting up this long after the last Stamp starts to slam down. */
const POINTS_AFTER_STAMPS_MS = 150;
/** A Give's landing holds this long after its last Stamp, while the Points count up. */
const GIVE_TAIL_MS = 1700;
/** A Redeem: the used Stamps pop out from the last one back, this far apart. */
const GHOST_STEP_MS = 55;
/** A Redeem rolls the row's count down, then the Points, these long after its landing starts. */
const REDEEM_COUNT_AT_MS = 100;
const REDEEM_POINTS_AT_MS = 150;
/** How long a Redeem's landing plays. */
const REDEEM_MS = 1400;

/** "Salamat, suki!" drops in first, then each pill this far apart. */
export const PILL_FIRST_MS = 200;
export const PILL_STEP_MS = 170;

/** A Give lands as a visit, a Redeem as a redeem: the kinds in the activity log. */
export type LandingKind = Activity["kind"];

/** A Stamp goal's row during a landing. */
export type GoalMotion = {
  /** The Stamps shown before and after (a count past the fill shows as a full row). */
  from: number;
  to: number;
  /** When the Stamp in slot i slams in (a Give) or pops out (a Redeem), or null if it stays put. */
  slotAt: (i: number) => number | null;
  /** When the row's count starts rolling. */
  countAt: number;
};

export type LandingMotion = {
  goals: Record<string, GoalMotion>;
  /** When the Points start rolling. */
  pointsAt: number;
  /** How long the whole landing plays. */
  duration: number;
};

type Goal = { id: string; count: number; fill: number };

/**
 * The schedule for a landing on a Card going from `before` to `after`. A Give slams each new Stamp
 * down one at a time, across the goals in order, then counts the Points up. A Redeem pops the used
 * Stamps out and rolls the counts down.
 */
export function landingMotion(kind: LandingKind, before: Goal[], after: Goal[]): LandingMotion {
  const goals: Record<string, GoalMotion> = {};
  let landed = 0;
  for (const goal of after) {
    const from = Math.min(before.find((b) => b.id === goal.id)?.count ?? 0, goal.fill);
    const to = Math.min(goal.count, goal.fill);
    if (kind === "visit") {
      const first = landed;
      landed += Math.max(0, to - from);
      goals[goal.id] = {
        from,
        to,
        slotAt: (i) => (i >= from && i < to ? GIVE_BASE_MS + (first + i - from) * STAMP_STEP_MS : null),
        countAt: GIVE_BASE_MS + (first + Math.max(0, to - from - 1)) * STAMP_STEP_MS + COUNT_AFTER_STAMP_MS,
      };
    } else {
      goals[goal.id] = {
        from,
        to,
        slotAt: (i) => (i >= to && i < from ? (from - 1 - i) * GHOST_STEP_MS : null),
        countAt: REDEEM_COUNT_AT_MS,
      };
    }
  }
  const stampsDone = GIVE_BASE_MS + landed * STAMP_STEP_MS;
  return kind === "visit"
    ? { goals, pointsAt: stampsDone + POINTS_AFTER_STAMPS_MS, duration: stampsDone + GIVE_TAIL_MS }
    : { goals, pointsAt: REDEEM_POINTS_AT_MS, duration: REDEEM_MS };
}

/** How long a count rolls from one number to another: longer for bigger jumps, at most 1.1 s. */
export const rollDuration = (from: number, to: number) => Math.min(1100, 300 + Math.abs(to - from) * 60);

/** A Give's pills, in the Card's order: "+1 Balik-Balik", "+2 Latte Lover", "+12 pts". */
export function earnedPills({ activity, card }: ActivityEntry): string[] {
  if (activity.kind !== "visit") return [];
  return [
    ...card.goals.filter((g) => activity.stampsAdded[g.id]).map((g) => `+${activity.stampsAdded[g.id]} ${g.name}`),
    ...(activity.pointsAdded ? [`+${formatNumber(activity.pointsAdded)} pts`] : []),
  ];
}

/**
 * The Reward a Give made ready, for the takeover's headline, or null if it readied none. When several
 * become ready at once, the filled Stamp goal's Reward leads.
 */
export function madeReady({ activity, before, card }: ActivityEntry): CardReward | null {
  if (activity.kind !== "visit") return null;
  const key = (r: CardReward) => `${r.kind}:${r.id}`;
  const wasReady = new Set(before.rewards.filter((r) => r.ready).map(key));
  const nowReady = card.rewards.filter((r) => r.ready && !wasReady.has(key(r)));
  return nowReady.find((r) => r.kind === "stamps") ?? nowReady[0] ?? null;
}

/** "Libreng gupit + ₱50 off", or "₱50 off ×2", for the toast after a Redeem. */
export function redeemedNames({ activity, card }: ActivityEntry): string {
  if (activity.kind !== "redeem") return "";
  return activity.rewards
    .map(({ id, qty }) => `${card.rewards.find((r) => r.id === id)?.name ?? "Reward"}${qty > 1 ? ` ×${qty}` : ""}`)
    .join(" + ");
}
