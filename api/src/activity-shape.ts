import type { HydratedDocument } from "mongoose";
import type { Balance } from "./card-shape";
import type { ActivityDoc } from "./models/activity";

/**
 * The Card's balances just before this activity: its stored balance after it, with the activity's own
 * Stamps and Points taken back off (a visit) or put back (a redeem).
 */
export function balanceBefore(activity: HydratedDocument<ActivityDoc>): Balance {
  const sign = activity.kind === "visit" ? -1 : 1;
  const stamps = new Map(activity.cardAfter.stamps);
  for (const [goalId, n] of (activity.kind === "visit" ? activity.stampsAdded : activity.stampsUsed) ?? []) {
    stamps.set(goalId, (stamps.get(goalId) ?? 0) + sign * n);
  }
  const points = (activity.kind === "visit" ? activity.pointsAdded : activity.pointsSpent) ?? 0;
  return { stamps, points: activity.cardAfter.points + sign * points };
}

/** The Items or Rewards as plain { id, qty } pairs. */
const plainCounts = (list: { id: string; qty: number }[] | null | undefined) => (list ?? []).map(({ id, qty }) => ({ id, qty }));
const perGoal = (map: Map<string, number> | null | undefined) => Object.fromEntries(map ?? []);

/**
 * The one shape every route returns an activity in. A visit carries its Items, the Stamps added to
 * each goal (by goal id) and the Points added; a redeem carries its Rewards, the Stamps used from each
 * goal and the Points spent.
 */
export function activityShape(activity: HydratedDocument<ActivityDoc>) {
  const common = {
    id: activity.id as string,
    kind: activity.kind,
    at: activity.at.toISOString(),
    memberName: activity.memberName,
  };
  return activity.kind === "visit"
    ? {
        ...common,
        items: plainCounts(activity.items),
        stampsAdded: perGoal(activity.stampsAdded),
        pointsAdded: activity.pointsAdded ?? 0,
      }
    : {
        ...common,
        rewards: plainCounts(activity.rewards),
        stampsUsed: perGoal(activity.stampsUsed),
        pointsSpent: activity.pointsSpent ?? 0,
      };
}
