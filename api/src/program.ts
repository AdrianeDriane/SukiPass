import { z } from "zod";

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

/** How many Stamps can fill a Stamp goal. */
export const FILLS = [6, 8, 10, 12];

const id = z.string().trim().min(1).max(40);
const name = (what: string, max = 40) =>
  z.string().trim().min(1, `Give the ${what} a name`).max(max, `Keep the ${what}'s name under ${max} characters`);
/** A whole number of at least `min`, with one message for anything else (an empty field arrives as null). */
const whole = (min: number, message: string) => z.number({ error: message }).int(message).min(min, message);

/** Fields the Program-wide checks below never read, so a bad one doesn't stop them running. */
const NOT_READ = new Set(["shopType", "name", "price", "points", "fill", "reward"]);

/**
 * With Points off, a Program keeps no Point values or Points Rewards, so nothing can earn or spend
 * them. They go before the checks run: the review hides them, so a refusal there would show nowhere.
 */
function dropPointsWhenOff(input: unknown): unknown {
  const isObject = (x: unknown): x is object => typeof x === "object" && x !== null;
  if (!isObject(input) || (input as { pointsOn?: unknown }).pointsOn !== false) return input;
  const { items } = input as { items?: unknown };
  return {
    ...input,
    items: Array.isArray(items) ? items.map((i) => (isObject(i) ? { ...i, points: null } : i)) : items,
    pointsRewards: [],
  };
}

const programFields = z.object({
  shopType: z.string().trim().min(1).max(30),
  items: z.array(
    z.object({
      id,
      name: name("Item"),
      price: whole(0, "Enter the price in whole pesos"),
      points: whole(1, "Use a whole number of Points, or leave it empty for none").nullable(),
    }),
  ),
  stampGoals: z
    .array(
      z.object({
        id,
        name: name("Stamp goal", 30),
        earnedBy: z.enum(["visit", "items"]),
        itemIds: z.array(id),
        fill: z.number().refine((n) => FILLS.includes(n), "A Stamp goal fills at 6, 8, 10 or 12 Stamps"),
        reward: name("Reward"),
      }),
    )
    .max(3, "A Program can have up to 3 Stamp goals"),
  pointsOn: z.boolean(),
  pointsRewards: z.array(
    z.object({
      id,
      name: name("Reward"),
      price: whole(1, "Enter the price in Points"),
    }),
  ),
});

/** The Program-wide rules: user story 18's, plus the ones that keep every Item and Reward reachable. */
function checkProgram(p: z.output<typeof programFields>, ctx: z.RefinementCtx) {
  const problem = (path: PropertyKey[], message: string) => ctx.addIssue({ code: "custom", path, message });
  if (p.pointsOn && (p.pointsRewards.length < 1 || p.pointsRewards.length > 3)) {
    problem(["pointsRewards"], "With Points on, add 1 to 3 Points Rewards");
  }
  if (!p.pointsOn && p.stampGoals.length === 0) {
    problem([], "Add a Stamp goal or turn Points on, so Members can earn something");
  }

  const itemIds = new Set<string>();
  p.items.forEach((item, i) => {
    if (itemIds.has(item.id)) problem(["items", i, "id"], "Two Items share this id");
    itemIds.add(item.id);
  });
  p.stampGoals.forEach((goal, i) => {
    if (goal.earnedBy !== "items") return;
    if (goal.itemIds.length === 0) problem(["stampGoals", i, "itemIds"], "Choose the Items that earn this Stamp");
    else if (goal.itemIds.some((itemId) => !itemIds.has(itemId))) {
      problem(["stampGoals", i, "itemIds"], "This Stamp goal names an Item that isn't on the Program");
    }
  });

  // A Stamp goal's Reward has the goal's id, so goal and Points Reward ids must not clash.
  const rewardIds = new Set(p.stampGoals.map((g) => g.id));
  if (rewardIds.size < p.stampGoals.length) problem(["stampGoals"], "Two Stamp goals share an id");
  p.pointsRewards.forEach((reward, i) => {
    if (rewardIds.has(reward.id)) problem(["pointsRewards", i, "id"], "Two Rewards share this id");
    rewardIds.add(reward.id);
  });
}

/** A Program as onboarding receives it. */
export const programInput = z.preprocess(
  dropPointsWhenOff,
  programFields.superRefine(checkProgram, {
    // Also run beside field errors, so the owner sees every refusal at once. The checks only read the
    // ids, earnedBy, itemIds, pointsOn and the lists, so they wait until those are well-formed.
    when: (payload) =>
      payload.issues.every((i) => {
        const path = i.path ?? [];
        // A list that's too long is still a list; a list of the wrong type isn't.
        return NOT_READ.has(String(path.at(-1))) || (path.length === 1 && i.code !== "invalid_type");
      }),
  }),
);
