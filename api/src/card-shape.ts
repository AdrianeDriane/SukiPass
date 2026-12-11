import type { HydratedDocument } from "mongoose";
import type { BusinessDoc } from "./models/business";
import { programRewards, type Program } from "./program";

/** A Card's balances: its Stamp count per Stamp goal id, and its Points. A Card, or one as it stood. */
export type Balance = { stamps?: Map<string, number> | null; points: number };

/**
 * The one Card shape every route returns a Card in: the Business's brand, each Stamp goal's count,
 * the Points balance, and every Reward with how far the Card is from it. The API does all the Reward
 * maths here, so the web app only displays it.
 */
export function cardShape(business: HydratedDocument<BusinessDoc>, card: Balance) {
  const program = business.program as Program;
  const stamps = (goalId: string) => card.stamps?.get(goalId) ?? 0;

  return {
    business: {
      id: business.id as string,
      name: business.name!,
      slug: business.slug!,
      logo: business.logo,
      color: business.color!,
      shopType: program.shopType,
    },
    /** `count` can pass `fill`: extra Stamps carry over. */
    goals: program.stampGoals.map((g) => ({ id: g.id, name: g.name, count: stamps(g.id), fill: g.fill, reward: g.reward })),
    /** The Points balance, or null when the Program has Points off. */
    points: program.pointsOn ? card.points : null,
    rewards: programRewards(program).map((reward) => {
      const have = reward.kind === "stamps" ? stamps(reward.id) : card.points;
      return {
        ...reward,
        /** Stamps on the goal, or the Points balance. */
        have,
        /** How many more Stamps or Points until it's ready: "3 more Stamps", "15 pts to go". */
        need: Math.max(0, reward.cost - have),
        ready: have >= reward.cost,
        /** How many times the Card can take it right now: a goal at 20/10 gives its Reward twice. */
        affordable: Math.floor(have / reward.cost),
      };
    }),
  };
}

export type CardShape = ReturnType<typeof cardShape>;
