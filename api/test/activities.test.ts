import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { seed } from "../src/seed";

const app = createApp();

beforeEach(async () => {
  await seed();
});

const as = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Signs in a seeded owner, as Counter mode's tab does. */
async function ownerOf(email: string) {
  return (await request(app).post("/auth/login").send({ email, password: "suki1234" })).body.token as string;
}

/** Not the demo's Bea Santos: a Member who starts with an empty Wallet and no history. */
async function signUpMember(name = "Ana Cruz", mobile = "0918 000 1111") {
  const res = await request(app).post("/members").send({ name, mobile });
  return { token: res.body.token as string, code: res.body.code as string };
}

/** Add to Wallet, from the Business page at `slug`. */
async function addToWallet(memberToken: string, slug: string) {
  const { id } = (await request(app).get(`/businesses/${slug}`)).body;
  await request(app).post("/me/cards").set(as(memberToken)).send({ businessId: id });
}

type Count = { id: string; qty: number };

const give = (ownerToken: string, code: string, items: Count[]) =>
  request(app).post("/counter/visits").set(as(ownerToken)).send({ code, items });

const redeem = (ownerToken: string, code: string, rewards: Count[]) =>
  request(app).post("/counter/redeems").set(as(ownerToken)).send({ code, rewards });

const latestActivityId = async (memberToken: string) =>
  (await request(app).get("/me/wallet").set(as(memberToken))).body.latestActivityId as string | null;

/** The phone's poll. */
const activities = (memberToken: string, after?: string | null) =>
  request(app)
    .get("/me/activities")
    .query(after ? { after } : {})
    .set(as(memberToken));

/** Ana with a fresh Gupit Kanto Card, and Gupit Kanto's owner token. */
async function anaAtGupitKanto() {
  const gupit = await ownerOf("gupit@sukipass.demo");
  const ana = await signUpMember();
  await addToWallet(ana.token, "gupit-kanto");
  return { gupit, ana };
}

const HAIRCUT = [{ id: "haircut", qty: 1 }];

describe("GET /me/activities?after=<id> (the phone's poll)", () => {
  it("returns only the Visits after the given id, oldest first, each with its updated Card", async () => {
    const { gupit, ana } = await anaAtGupitKanto();
    await give(gupit, ana.code, HAIRCUT);
    const after = await latestActivityId(ana.token);
    const second = await give(gupit, ana.code, HAIRCUT);
    const third = await give(gupit, ana.code, [{ id: "shave", qty: 1 }]);

    const res = await activities(ana.token, after);

    expect(res.status).toBe(200);
    expect(res.body.map((e: { activity: { id: string } }) => e.activity.id)).toEqual([
      second.body.activity.id,
      third.body.activity.id,
    ]);
    expect(res.body[0]).toMatchObject({
      activity: { kind: "visit", items: HAIRCUT, stampsAdded: { "suki-cuts": 1 }, pointsAdded: 15 },
      card: { business: { slug: "gupit-kanto" }, goals: [{ id: "suki-cuts", count: 2 }], points: 30 },
    });
    expect(res.body[1]).toMatchObject({
      activity: { kind: "visit", stampsAdded: { "suki-cuts": 1 }, pointsAdded: 10 },
      card: { goals: [{ id: "suki-cuts", count: 3 }], points: 40 },
    });
  });

  it("returns all the Member's activities with no id, for a Wallet that had none when the poll started", async () => {
    const { gupit, ana } = await anaAtGupitKanto();
    const after = await latestActivityId(ana.token);
    expect(after).toBeNull();
    expect((await activities(ana.token, after)).body).toEqual([]);

    const first = await give(gupit, ana.code, HAIRCUT);

    const res = await activities(ana.token, after);
    expect(res.body.map((e: { activity: { id: string } }) => e.activity.id)).toEqual([first.body.activity.id]);
    expect(await latestActivityId(ana.token)).toBe(first.body.activity.id);
  });

  it("gives 410 after an id that isn't one of the Member's activities, as after a reseed, so the phone starts again", async () => {
    const { gupit, ana } = await anaAtGupitKanto();
    await give(gupit, ana.code, HAIRCUT);
    const after = await latestActivityId(ana.token);
    const carlo = await signUpMember("Carlo Reyes", "0918 222 3344");
    await addToWallet(carlo.token, "gupit-kanto");
    await give(gupit, carlo.code, HAIRCUT);

    expect((await activities(carlo.token, after)).status).toBe(410);
    expect((await activities(carlo.token, "5eed0000000000000000ffff")).status).toBe(410);
    expect((await activities(ana.token, after)).status).toBe(200);
  });

  it("gives 400 for an id that can't be an activity's", async () => {
    const { ana } = await anaAtGupitKanto();

    expect((await activities(ana.token, "not-an-id")).status).toBe(400);
  });

  it("returns only activities on the Member's own Cards", async () => {
    const { gupit, ana } = await anaAtGupitKanto();
    const carlo = await signUpMember("Carlo Reyes", "0918 222 3344");
    await addToWallet(carlo.token, "gupit-kanto");
    const after = await latestActivityId(ana.token);

    await give(gupit, carlo.code, HAIRCUT);
    const anas = await give(gupit, ana.code, HAIRCUT);

    const res = await activities(ana.token, after);
    expect(res.body.map((e: { activity: { id: string } }) => e.activity.id)).toEqual([anas.body.activity.id]);
    expect(res.body[0].activity.memberName).toBe("Ana Cruz");
  });

  it("also returns each Card as it was before, so the phone sees which Rewards a Give made ready", async () => {
    const { gupit, ana } = await anaAtGupitKanto();
    // 9 Hair washes: Suki Cuts 9/10 and 45 pts, so the 10th Stamp's Haircut readies two Rewards at once.
    for (let i = 0; i < 9; i++) await give(gupit, ana.code, [{ id: "hair-wash", qty: 1 }]);
    const after = await latestActivityId(ana.token);

    await give(gupit, ana.code, HAIRCUT);

    const [entry] = (await activities(ana.token, after)).body;
    expect(entry.before).toMatchObject({ goals: [{ id: "suki-cuts", count: 9, fill: 10 }], points: 45 });
    expect(entry.before.rewards).toMatchObject([
      { id: "suki-cuts", name: "Libreng gupit", ready: false },
      { id: "50-off", name: "₱50 off", ready: false },
      { id: "free-hair-wash", ready: false },
      { id: "libreng-gupit", ready: false },
    ]);
    expect(entry.card).toMatchObject({ goals: [{ id: "suki-cuts", count: 10 }], points: 60 });
    expect(entry.card.rewards).toMatchObject([
      { id: "suki-cuts", ready: true },
      { id: "50-off", ready: true },
      { id: "free-hair-wash", ready: false },
      { id: "libreng-gupit", ready: false },
    ]);
  });

  it("gives a Give and a Redeem that land in one poll each its own before and after", async () => {
    const { gupit, ana } = await anaAtGupitKanto();
    for (let i = 0; i < 9; i++) await give(gupit, ana.code, [{ id: "hair-wash", qty: 1 }]);
    const after = await latestActivityId(ana.token);

    await give(gupit, ana.code, HAIRCUT);
    await redeem(gupit, ana.code, [
      { id: "suki-cuts", qty: 1 },
      { id: "50-off", qty: 1 },
    ]);

    const [given, redeemed] = (await activities(ana.token, after)).body;
    expect(given.before).toMatchObject({ goals: [{ count: 9 }], points: 45 });
    expect(given.card).toMatchObject({ goals: [{ count: 10 }], points: 60 });
    expect(redeemed.activity).toMatchObject({
      kind: "redeem",
      rewards: [
        { id: "suki-cuts", qty: 1 },
        { id: "50-off", qty: 1 },
      ],
      stampsUsed: { "suki-cuts": 10 },
      pointsSpent: 50,
    });
    expect(redeemed.before).toMatchObject({ goals: [{ count: 10 }], points: 60 });
    expect(redeemed.card).toMatchObject({ goals: [{ count: 0 }], points: 10 });
    expect(redeemed.card.rewards.filter((r: { ready: boolean }) => r.ready)).toEqual([]);
  });
});
