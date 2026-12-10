// A Business's Program, embedded in its document. See the spec's "Data model".

export type Item = {
  id: string;
  name: string;
  /** Whole pesos. Shown on the Business page Menu only; the Reward maths never uses it. */
  price: number;
  /** Points earned per unit, or null for none. */
  points: number | null;
};

export type StampGoal = {
  id: string;
  name: string;
  /** "visit": +1 per Visit. "items": +1 per unit of the chosen Items. */
  earnedBy: "visit" | "items";
  itemIds: string[];
  /** How many Stamps fill it: 6, 8, 10 or 12. */
  fill: number;
  /** The Reward's name. The Reward's id is the goal's id. */
  reward: string;
};

export type PointsReward = {
  id: string;
  name: string;
  /** Price in Points. */
  price: number;
};

export type Program = {
  /** The type of shop, from the preset it started as ("Cafe", "Barbershop"…). Shown on the Card. */
  shopType: string;
  items: Item[];
  stampGoals: StampGoal[];
  pointsOn: boolean;
  pointsRewards: PointsReward[];
};

/** What each Item earns: its Points (when Points are on) and any chosen-Items Stamp goals it counts toward. */
export function itemEarnings(program: Program) {
  return program.items.map((item) => ({
    id: item.id,
    name: item.name,
    price: item.price,
    earns: {
      points: program.pointsOn && item.points ? item.points : null,
      goals: program.stampGoals
        .filter((g) => g.earnedBy === "items" && g.itemIds.includes(item.id))
        .map((g) => ({ id: g.id, name: g.name })),
    },
  }));
}

/** Every Reward on offer: each Stamp goal's Reward (whose id is the goal's id), then the Points Rewards. */
export function programRewards(program: Program) {
  return [
    ...program.stampGoals.map((g) => ({ id: g.id, name: g.reward, kind: "stamps" as const, cost: g.fill })),
    ...(program.pointsOn
      ? program.pointsRewards.map((r) => ({ id: r.id, name: r.name, kind: "points" as const, cost: r.price }))
      : []),
  ];
}
