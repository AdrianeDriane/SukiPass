// Shapes the API returns. The API does the maths; the web app only displays it.

export type ProgramItem = { id: string; name: string; price: number; points: number | null };
export type StampGoal = {
  id: string;
  name: string;
  earnedBy: "visit" | "items";
  itemIds: string[];
  fill: number;
  reward: string;
};
export type PointsReward = { id: string; name: string; price: number };
export type Program = {
  shopType: string;
  items: ProgramItem[];
  stampGoals: StampGoal[];
  pointsOn: boolean;
  pointsRewards: PointsReward[];
};

/** GET /business */
export type OwnerBusiness = {
  id: string;
  email: string;
  name: string | null;
  slug: string | null;
  logo: string | null;
  color: string | null;
  program: Program | null;
  onboarded: boolean;
};

/** A Reward on a Card, with how far the Card is from it. The API does this maths. */
export type CardReward = {
  /** A Stamp goal's Reward has the goal's id. */
  id: string;
  name: string;
  kind: "stamps" | "points";
  /** Its cost: the goal's fill, or the price in Points. */
  cost: number;
  /** Stamps on the goal, or the Points balance. */
  have: number;
  /** How many more until it's ready: "3 more Stamps", "15 pts to go". */
  need: number;
  ready: boolean;
  /** How many times the Card can take it right now. */
  affordable: number;
};

/** The one Card shape every route returns a Card in. */
export type CardShape = {
  business: { id: string; name: string; slug: string; logo: string | null; color: string; shopType: string };
  /** `count` can pass `fill`: extra Stamps carry over. */
  goals: { id: string; name: string; count: number; fill: number; reward: string }[];
  /** The Points balance, or null when the Program has Points off. */
  points: number | null;
  rewards: CardReward[];
};

/** POST /members: signs a Member up, or back in. */
export type MemberSignIn = { token: string; name: string; code: string };

/** GET /me/wallet */
export type Wallet = {
  name: string;
  code: string;
  /** Newest first. */
  cards: CardShape[];
  /** Where the phone's poll for new Visits and Redeems starts. */
  latestActivityId: string | null;
};

/** GET /businesses/:slug */
export type BusinessPage = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  color: string;
  shopType: string;
  goals: { id: string; name: string; fill: number; reward: string; everyVisit: boolean }[];
  pointsOn: boolean;
  items: {
    id: string;
    name: string;
    price: number;
    earns: { points: number | null; goals: { id: string; name: string }[] };
  }[];
  rewards: { id: string; name: string; kind: "stamps" | "points"; cost: number }[];
  /** Sent with a Member token: their Card here, or null if they haven't added it. Absent otherwise. */
  card?: CardShape | null;
};

/** GET /presets: the 4 ready-made Programs, one per type of shop. */
export type Preset = { id: string; program: Program };

/** An Item or Reward id and how many of it. */
export type Count = { id: string; qty: number };

/** A Visit or a Redeem, from the one activity log. Stamp counts are keyed by Stamp goal id. */
export type Activity = { id: string; at: string; memberName: string } & (
  | { kind: "visit"; items: Count[]; stampsAdded: Record<string, number>; pointsAdded: number }
  | { kind: "redeem"; rewards: Count[]; stampsUsed: Record<string, number>; pointsSpent: number }
);

/** GET /counter/members/:code: the Member the Card QR names, and their Card at this Business. */
export type CounterMember = { name: string; code: string; card: CardShape };

/** POST /counter/visits and POST /counter/redeems */
export type CounterResult = { activity: Activity; card: CardShape };

/**
 * GET /me/activities: one new Visit or Redeem on the Member's Cards, with the Card just before it and
 * the updated Card. The phone compares the two, so the web app never does the Reward maths.
 */
export type ActivityEntry = { activity: Activity; before: CardShape; card: CardShape };

/**
 * GET /business/dashboard. "The last 7 days" are today and the 6 days before it, so the tiles add up
 * to the chart's last 7 bars.
 */
export type Dashboard = {
  tiles: { members: number; visits: number; stampsGiven: number; pointsGiven: number; rewardsRedeemed: number };
  /** The 28 days ending today, oldest first. `date` is YYYY-MM-DD on the laptop's clock. */
  visitsPerDay: { date: string; visits: number }[];
  /** The 10 newest Visits and Redeems, newest first. */
  feed: Activity[];
};
