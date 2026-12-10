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
};

/** GET /presets: the 4 ready-made Programs, one per type of shop. */
export type Preset = { id: string; program: Program };
