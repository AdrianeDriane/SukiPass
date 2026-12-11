import type { Count } from "./give-redeem";

// The seeded Members, their Cards and what they did, dated back from when the seed runs. Ids, names,
// mobiles and codes are fixed; dates are not, so the dashboard looks fresh whatever day the seed runs.

/** A fixed id: "5eed", then the tag padded with zeros. Tags: b01 a Business, a01 a Member, c101 a Card. */
const seedId = (tag: string) => `5eed${tag.padStart(20, "0")}`;

/** Each seeded Business's number, which its id and its Cards' ids carry. */
const BUSINESS_NO = { gupitKanto: 1, tintaInkStudio: 2, tsaaMo: 3 } as const;

type BusinessKey = keyof typeof BUSINESS_NO;

const businessId = (business: BusinessKey) => seedId(`b${String(BUSINESS_NO[business]).padStart(2, "0")}`);

export const SEED_IDS = {
  gupitKanto: businessId("gupitKanto"),
  tintaInkStudio: businessId("tintaInkStudio"),
  tsaaMo: businessId("tsaaMo"),
} as const;

/** One Visit's Items, or one Redeem's Rewards, at a moment in the past. */
type SeedEvent = { at: Date } & ({ give: Count[] } | { redeem: Count[] });

type SeedCard = { id: string; business: string; addedAt: Date; history: SeedEvent[] };

type SeedMember = { id: string; name: string; mobile: string; code: string; joinedAt: Date; cards: SeedCard[] };

/** `days` days before `now`'s date, at hour:minute local time. */
const dayAt = (now: Date, days: number, hour: number, minute = 0) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, hour, minute);

const one = (id: string): Count[] => [{ id, qty: 1 }];

/** A Member's Card at a Business: the Business's number, then the Member's. */
const cardId = (business: BusinessKey, memberNo: number) =>
  seedId(`c${BUSINESS_NO[business]}${String(memberNo).padStart(2, "0")}`);

/**
 * Bea Santos, the Member on the iPhone. Her Cards come out as the stage path needs them, in the
 * prototype's Wallet order (Gupit Kanto first, as it was added last):
 * - Gupit Kanto: 9 Haircut Visits, then a Redeem of 2 × ₱50 off: Suki Cuts 9/10 and 35 pts, so beat
 *   5's Haircut makes Libreng gupit and ₱50 off Ready together.
 * - Tinta Ink Studio: a Medium tattoo and 2 Piercings in one Visit: 180 pts, so Free touch-up is Ready.
 * - Tsaa Mo: 5 milk tea Visits: Sip Suki 5/8.
 */
function bea(now: Date): SeedMember {
  const haircuts: SeedEvent[] = [26, 23, 20, 17, 14, 11, 8, 5, 2].map((days) => ({
    at: dayAt(now, days, 17, 30),
    give: one("haircut"),
  }));
  const milkTeas = ["classic-milk-tea", "taro-milk-tea", "wintermelon", "brown-sugar-boba", "taro-milk-tea"];
  return {
    id: seedId("a01"),
    name: "Bea Santos",
    mobile: "09175550123",
    code: "123456",
    joinedAt: dayAt(now, 50, 14, 0),
    cards: [
      {
        id: cardId("gupitKanto", 1),
        business: SEED_IDS.gupitKanto,
        addedAt: dayAt(now, 30, 17, 0),
        history: [...haircuts, { at: dayAt(now, 2, 17, 35), redeem: [{ id: "50-off", qty: 2 }] }],
      },
      {
        id: cardId("tintaInkStudio", 1),
        business: SEED_IDS.tintaInkStudio,
        addedAt: dayAt(now, 40, 15, 0),
        history: [
          {
            at: dayAt(now, 12, 15, 0),
            give: [
              { id: "medium-tattoo", qty: 1 },
              { id: "piercing", qty: 2 },
            ],
          },
        ],
      },
      {
        id: cardId("tsaaMo", 1),
        business: SEED_IDS.tsaaMo,
        addedAt: dayAt(now, 50, 14, 0),
        history: [18, 13, 9, 6, 3].map((days, i) => ({ at: dayAt(now, days, 14, 10 * i), give: one(milkTeas[i]!) })),
      },
    ],
  };
}

const CUT = one("haircut");
const SHAVE = one("shave");
const CUT_SHAVE = [...CUT, ...SHAVE];
const CUT_WASH = [...CUT, ...one("hair-wash")];
const CUT_SHAVE_WASH = [...CUT_SHAVE, ...one("hair-wash")];
const FIFTY_OFF = one("50-off");

/**
 * One of Gupit Kanto's other Members and their habit: they first came `since` days ago and come back
 * every `every` days until today, with the same order each time. `redeems` maps a Visit's number
 * (1 for their first) to the Rewards they took straight after it.
 */
type GupitKantoMember = {
  name: string;
  every: number;
  since: number;
  order: Count[];
  redeems?: Record<number, Count[]>;
};

/**
 * Gupit Kanto's other 24 Members. With Bea they make 4 weeks of history: 25 Members, 118 Visits
 * (4 of them earlier today, and more in recent weeks) and 10 Redeems, 5 of those in the last 7 days.
 */
const GUPIT_KANTO_MEMBERS: GupitKantoMember[] = [
  { name: "Paolo Reyes", every: 3, since: 27, order: CUT, redeems: { 4: FIFTY_OFF, 10: one("suki-cuts") } },
  { name: "Jun Dela Cruz", every: 4, since: 26, order: CUT_SHAVE },
  { name: "Marco Villanueva", every: 5, since: 27, order: CUT, redeems: { 5: FIFTY_OFF } },
  { name: "Rico Bautista", every: 7, since: 27, order: CUT_WASH },
  { name: "Jomar Garcia", every: 4, since: 24, order: CUT, redeems: { 6: FIFTY_OFF } },
  { name: "Kevin Mendoza", every: 6, since: 23, order: CUT_SHAVE },
  { name: "Carlo Ramos", every: 3, since: 22, order: CUT, redeems: { 4: FIFTY_OFF } },
  { name: "Miguel Torres", every: 7, since: 26, order: SHAVE },
  { name: "Enzo Aquino", every: 5, since: 21, order: CUT_WASH, redeems: { 3: FIFTY_OFF } },
  { name: "Nico Fernandez", every: 4, since: 19, order: CUT, redeems: { 5: FIFTY_OFF } },
  { name: "JR Castillo", every: 6, since: 25, order: CUT_SHAVE },
  { name: "Paulo Navarro", every: 9, since: 27, order: CUT },
  { name: "Mark Domingo", every: 5, since: 18, order: CUT },
  { name: "Ryan Santiago", every: 3, since: 14, order: CUT_WASH, redeems: { 4: FIFTY_OFF } },
  { name: "Leo Pascual", every: 4, since: 13, order: CUT },
  { name: "Arvin Manalo", every: 7, since: 15, order: CUT_SHAVE },
  { name: "Dennis Ocampo", every: 5, since: 12, order: SHAVE },
  { name: "Bong Salazar", every: 6, since: 24, order: CUT_SHAVE_WASH, redeems: { 2: FIFTY_OFF } },
  { name: "Ramon Lim", every: 4, since: 10, order: CUT },
  { name: "Gabby Tan", every: 3, since: 11, order: CUT },
  { name: "Joshua Cruz", every: 5, since: 9, order: CUT_WASH },
  { name: "Iñigo Mercado", every: 4, since: 7, order: CUT },
  { name: "Vince Soriano", every: 3, since: 5, order: CUT },
  { name: "Andre Lopez", every: 2, since: 5, order: SHAVE },
];

const MINUTE = 60_000;

/**
 * Gupit Kanto's other Members as seeded Members, numbered from 2 (Bea is 1). A Visit on an earlier
 * day is during opening hours, 10:00 to 20:00, at a time that varies with the Member and the Visit.
 * Today's are spread over the time before `now`, so they land today and in the past whatever time
 * the seed runs. A Redeem comes a moment after its Visit.
 */
function gupitKantoMembers(now: Date): SeedMember[] {
  const visitsToday = GUPIT_KANTO_MEMBERS.filter((m) => m.since % m.every === 0);
  const gap = Math.min(40 * MINUTE, (now.getTime() - dayAt(now, 0, 0).getTime()) / (visitsToday.length + 1));
  const visitAt = (member: GupitKantoMember, memberNo: number, visitNo: number, days: number) =>
    days === 0
      ? new Date(now.getTime() - (visitsToday.length - visitsToday.indexOf(member)) * gap)
      : dayAt(now, days, 10 + ((memberNo * 3 + visitNo * 7) % 10), (memberNo * 17 + visitNo * 23) % 60);

  return GUPIT_KANTO_MEMBERS.map((member, i) => {
    const memberNo = i + 2;
    const history: SeedEvent[] = [];
    for (let days = member.since, visitNo = 1; days >= 0; days -= member.every, visitNo++) {
      const at = visitAt(member, memberNo, visitNo, days);
      history.push({ at, give: member.order });
      const rewards = member.redeems?.[visitNo];
      if (rewards) history.push({ at: new Date(at.getTime() + Math.min(2 * MINUTE, gap / 3)), redeem: rewards });
    }
    const addedAt = new Date(history[0]!.at.getTime() - 5 * MINUTE);
    return {
      id: seedId(`a${String(memberNo).padStart(2, "0")}`),
      name: member.name,
      mobile: `0920555${1000 + memberNo}`,
      code: String(400000 + memberNo * 1111),
      joinedAt: addedAt,
      cards: [{ id: cardId("gupitKanto", memberNo), business: SEED_IDS.gupitKanto, addedAt, history }],
    };
  });
}

/** Every seeded Member, with their Cards and history, dated back from `now`. */
export function seedMembers(now: Date): SeedMember[] {
  return [bea(now), ...gupitKantoMembers(now)];
}
