import type { HydratedDocument } from "mongoose";
import { HttpError } from "./http-error";
import { Activity, Card } from "./models";
import type { BusinessDoc } from "./models/business";
import type { CardDoc } from "./models/card";
import type { MemberDoc } from "./models/member";
import { programRewards, type Program } from "./program";

// The Give and Redeem rules. The counter routes call these, and so does the seed when it replays
// history in the past, so every balance matches the activity log.

/** An Item or Reward id and how many of it. */
export type Count = { id: string; qty: number };

/** The same id listed twice counts once, with the quantities added up. */
function tally(counts: Count[]): Count[] {
  const byId = new Map<string, number>();
  for (const { id, qty } of counts) byId.set(id, (byId.get(id) ?? 0) + qty);
  return [...byId].map(([id, qty]) => ({ id, qty }));
}

/**
 * What a Give of these Items earns: +1 on each every-Visit Stamp goal, however much is bought; +1 on
 * each chosen-Items Stamp goal per unit of its Items; and, with Points on, each Item's Point value
 * times its quantity. Only goals that get Stamps are listed.
 */
function earnings(program: Program, items: Count[]) {
  const qty = (itemId: string) => items.find((i) => i.id === itemId)?.qty ?? 0;
  const stampsAdded: Record<string, number> = {};
  for (const goal of program.stampGoals) {
    const n = goal.earnedBy === "visit" ? 1 : goal.itemIds.reduce((sum, itemId) => sum + qty(itemId), 0);
    if (n > 0) stampsAdded[goal.id] = n;
  }
  const pointsAdded = program.pointsOn
    ? items.reduce((sum, i) => sum + (program.items.find((item) => item.id === i.id)!.points ?? 0) * i.qty, 0)
    : 0;
  return { stampsAdded, pointsAdded };
}

/** The Business at the counter, the Member whose code was scanned or typed, and their Card here. */
export type ScannedCard = {
  business: HydratedDocument<BusinessDoc>;
  member: HydratedDocument<MemberDoc>;
  card: HydratedDocument<CardDoc>;
};

/**
 * Who and where an activity is about, the same for a visit and a redeem, and the Card's Stamps and
 * Points just after it.
 */
const activityAbout = ({ business, member, card }: ScannedCard, updated: HydratedDocument<CardDoc>, at: Date) => ({
  at,
  business: business._id,
  card: card._id,
  member: member._id,
  memberName: member.name,
  cardAfter: { stamps: updated.stamps, points: updated.points },
});

/**
 * A Give: one Visit's Stamps and Points onto the Member's Card, logged as a visit activity at `at`
 * (now, unless the seed is replaying history). Refused with 400, logging nothing, if it would earn nothing.
 */
export async function give(scanned: ScannedCard, rawItems: Count[], at = new Date()) {
  const program = scanned.business.program as Program;
  const items = tally(rawItems);
  if (items.some((i) => !program.items.some((item) => item.id === i.id))) {
    throw new HttpError(400, "That Item isn't on this Program");
  }

  const { stampsAdded, pointsAdded } = earnings(program, items);
  if (Object.keys(stampsAdded).length === 0 && pointsAdded === 0) {
    throw new HttpError(400, "This Give earns nothing. Pick an Item that earns Stamps or Points.");
  }

  const inc: Record<string, number> = { points: pointsAdded };
  for (const [goalId, n] of Object.entries(stampsAdded)) inc[`stamps.${goalId}`] = n;
  const updated = await Card.findByIdAndUpdate(scanned.card._id, { $inc: inc }, { returnDocument: "after" });
  if (!updated) throw new HttpError(404, "That Card is gone");
  const activity = await Activity.create({
    kind: "visit",
    ...activityAbout(scanned, updated, at),
    items,
    stampsAdded,
    pointsAdded,
  });
  return { activity, card: updated };
}

/**
 * What a Redeem of these Rewards costs: a Stamp goal's Reward takes its fill count from the goal for
 * each one taken, and a Points Reward its price. Refused with 400 for a Reward not on the Program.
 */
function costs(program: Program, rewards: Count[]) {
  const offered = programRewards(program);
  const stampsUsed: Record<string, number> = {};
  let pointsSpent = 0;
  for (const { id, qty } of rewards) {
    const reward = offered.find((r) => r.id === id);
    if (!reward) throw new HttpError(400, "That Reward isn't on this Program");
    if (reward.kind === "stamps") stampsUsed[id] = reward.cost * qty;
    else pointsSpent += reward.cost * qty;
  }
  return { stampsUsed, pointsSpent };
}

/**
 * A Redeem: takes the Rewards' total cost off each balance, logged as a redeem activity at `at` (now,
 * unless the seed is replaying history). Extra Stamps carry over (12/10 becomes 2/10). Refused with 400,
 * changing nothing, when a balance can't cover it. A Redeem is not a Visit, so it earns nothing.
 */
export async function redeem(scanned: ScannedCard, rawRewards: Count[], at = new Date()) {
  const program = scanned.business.program as Program;
  const rewards = tally(rawRewards);
  if (rewards.length === 0) throw new HttpError(400, "Pick a Reward to redeem");
  const { stampsUsed, pointsSpent } = costs(program, rewards);

  // Only a Card that still covers every cost matches, so no balance goes below 0, even when two
  // Confirms land at once.
  const covers: Record<string, unknown> = { _id: scanned.card._id };
  const inc: Record<string, number> = {};
  if (pointsSpent > 0) {
    covers.points = { $gte: pointsSpent };
    inc.points = -pointsSpent;
  }
  for (const [goalId, n] of Object.entries(stampsUsed)) {
    covers[`stamps.${goalId}`] = { $gte: n };
    inc[`stamps.${goalId}`] = -n;
  }
  const updated = await Card.findOneAndUpdate(covers, { $inc: inc }, { returnDocument: "after" });
  if (!updated) throw new HttpError(400, "The Card doesn't have enough Stamps or Points for those Rewards");

  const activity = await Activity.create({
    kind: "redeem",
    ...activityAbout(scanned, updated, at),
    rewards,
    stampsUsed,
    pointsSpent,
  });
  return { activity, card: updated };
}
