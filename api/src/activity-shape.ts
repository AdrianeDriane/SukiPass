import type { HydratedDocument } from "mongoose";
import type { ActivityDoc } from "./models/activity";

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
