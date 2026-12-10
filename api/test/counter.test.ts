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

/** Kapé Tayo, onboarded live from the Cafe preset as in beat 2. Returns its owner token. */
async function onboardKapeTayo() {
  const { token } = (await request(app).post("/auth/signup").send({ email: "kape@example.com", password: "secret123" }))
    .body;
  const presets = await request(app).get("/presets").set(as(token));
  const program = presets.body.find((p: { id: string }) => p.id === "cafe").program;
  await request(app).post("/business/onboarding").set(as(token)).send({ name: "Kapé Tayo", logo: null, color: "#6B4226", program });
  return token as string;
}

/** Not the demo's Bea Santos, whom the seed gives Cards and history: a Member who starts with an empty Wallet. */
async function signUpMember(name = "Ana Cruz", mobile = "0918 000 1111") {
  const res = await request(app).post("/members").send({ name, mobile });
  return { token: res.body.token as string, code: res.body.code as string };
}

/** Add to Wallet, from the Business page at `slug`. */
async function addToWallet(memberToken: string, slug: string) {
  const { id } = (await request(app).get(`/businesses/${slug}`)).body;
  await request(app).post("/me/cards").set(as(memberToken)).send({ businessId: id });
}

const lookup = (ownerToken: string, code: string) => request(app).get(`/counter/members/${code}`).set(as(ownerToken));

type Count = { id: string; qty: number };

const give = (ownerToken: string, code: string, items: Count[]) =>
  request(app).post("/counter/visits").set(as(ownerToken)).send({ code, items });

const redeem = (ownerToken: string, code: string, rewards: Count[]) =>
  request(app).post("/counter/redeems").set(as(ownerToken)).send({ code, rewards });

const wallet = (memberToken: string) => request(app).get("/me/wallet").set(as(memberToken));

/** A Member with a fresh Card at Kapé Tayo, and Kapé Tayo's owner token. */
async function atKapeTayo() {
  const kape = await onboardKapeTayo();
  const ana = await signUpMember();
  await addToWallet(ana.token, "kape-tayo");
  return { kape, ana };
}

describe("GET /counter/members/:code", () => {
  it("returns the Member's name and their Card at this Business, in the Card shape", async () => {
    const gupit = await ownerOf("gupit@sukipass.demo");
    const ana = await signUpMember();
    await addToWallet(ana.token, "tsaa-mo");
    await addToWallet(ana.token, "gupit-kanto");

    const res = await lookup(gupit, ana.code);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      name: "Ana Cruz",
      code: ana.code,
      card: {
        business: { name: "Gupit Kanto", slug: "gupit-kanto" },
        goals: [{ id: "suki-cuts", name: "Suki Cuts", count: 0, fill: 10 }],
        points: 0,
      },
    });
  });

  it("gives 404, saying how to join, when the Member has no Card here", async () => {
    const kape = await onboardKapeTayo();
    const ana = await signUpMember();
    await addToWallet(ana.token, "gupit-kanto");

    const res = await lookup(kape, ana.code);

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("No Kapé Tayo Card yet. Ask them to scan the Join QR.");
  });

  it("gives 404 for a code no Member has", async () => {
    const res = await lookup(await ownerOf("gupit@sukipass.demo"), "000000");

    expect(res.status).toBe(404);
  });
});

describe("POST /counter/visits (Give)", () => {
  it("gives beat 4's order its Stamps and Points: +1 Balik-Balik, +2 Latte Lover, +12 pts", async () => {
    const { kape, ana } = await atKapeTayo();

    const res = await give(kape, ana.code, [
      { id: "iced-latte", qty: 2 },
      { id: "ensaymada", qty: 1 },
    ]);

    expect(res.status).toBe(201);
    expect(res.body.card).toMatchObject({
      goals: [
        { id: "balik-balik", count: 1 },
        { id: "latte-lover", count: 2 },
      ],
      points: 12,
    });
  });

  it("logs a visit activity with its Items, the Stamps added to each goal, and the Points added", async () => {
    const { kape, ana } = await atKapeTayo();

    const res = await give(kape, ana.code, [
      { id: "iced-latte", qty: 2 },
      { id: "ensaymada", qty: 1 },
    ]);

    expect(res.body.activity).toEqual({
      id: expect.any(String),
      kind: "visit",
      at: expect.any(String),
      memberName: "Ana Cruz",
      items: [
        { id: "iced-latte", qty: 2 },
        { id: "ensaymada", qty: 1 },
      ],
      stampsAdded: { "balik-balik": 1, "latte-lover": 2 },
      pointsAdded: 12,
    });
    expect((await wallet(ana.token)).body.latestActivityId).toBe(res.body.activity.id);
  });

  it("gives an every-Visit Stamp goal +1 however many Items are bought, and +1 with none", async () => {
    const gupit = await ownerOf("gupit@sukipass.demo");
    const ana = await signUpMember();
    await addToWallet(ana.token, "gupit-kanto");

    const order = await give(gupit, ana.code, [
      { id: "haircut", qty: 3 },
      { id: "shave", qty: 1 },
    ]);
    // No Items at all, as the Give Stamp button sends.
    const noItems = await give(gupit, ana.code, []);

    expect(order.body.activity).toMatchObject({ stampsAdded: { "suki-cuts": 1 }, pointsAdded: 55 });
    expect(noItems.status).toBe(201);
    expect(noItems.body.activity).toMatchObject({ stampsAdded: { "suki-cuts": 1 }, pointsAdded: 0 });
    expect(noItems.body.card).toMatchObject({ goals: [{ id: "suki-cuts", count: 2 }], points: 55 });
  });

  it("gives a chosen-Items Stamp goal +1 per unit of its Items, with no Points when Points are off", async () => {
    const tsaa = await ownerOf("tsaa@sukipass.demo");
    const ana = await signUpMember();
    await addToWallet(ana.token, "tsaa-mo");

    const res = await give(tsaa, ana.code, [
      { id: "classic-milk-tea", qty: 2 },
      { id: "taro-milk-tea", qty: 1 },
    ]);

    expect(res.body.activity).toMatchObject({ stampsAdded: { "sip-suki": 3 }, pointsAdded: 0 });
    expect(res.body.card).toMatchObject({ goals: [{ id: "sip-suki", count: 3 }], points: null });
  });

  it("adds up Points as each Item's Point value times its quantity", async () => {
    const tinta = await ownerOf("tinta@sukipass.demo");
    const ana = await signUpMember();
    await addToWallet(ana.token, "tinta-ink-studio");

    const res = await give(tinta, ana.code, [
      { id: "medium-tattoo", qty: 1 },
      { id: "piercing", qty: 2 },
    ]);

    expect(res.body.activity).toMatchObject({ stampsAdded: {}, pointsAdded: 180 });
    expect(res.body.card).toMatchObject({ goals: [], points: 180 });
  });

  it("refuses a Give that earns nothing with 400, and logs nothing", async () => {
    const tinta = await ownerOf("tinta@sukipass.demo");
    const ana = await signUpMember();
    await addToWallet(ana.token, "tinta-ink-studio");

    const res = await give(tinta, ana.code, []);

    expect(res.status).toBe(400);
    const after = await wallet(ana.token);
    expect(after.body.latestActivityId).toBeNull();
    expect(after.body.cards[0].points).toBe(0);
  });

  it("refuses an Item that isn't on the Program, and a quantity under 1", async () => {
    const { kape, ana } = await atKapeTayo();

    expect((await give(kape, ana.code, [{ id: "haircut", qty: 1 }])).status).toBe(400);
    expect((await give(kape, ana.code, [{ id: "iced-latte", qty: 0 }])).status).toBe(400);
    expect((await wallet(ana.token)).body.latestActivityId).toBeNull();
  });

  it("gives 404 to a Member with no Card here, and doesn't create one", async () => {
    const kape = await onboardKapeTayo();
    const ana = await signUpMember();

    const res = await give(kape, ana.code, [{ id: "iced-latte", qty: 1 }]);

    expect(res.status).toBe(404);
    expect((await wallet(ana.token)).body.cards).toEqual([]);
  });
});

describe("the Card shape after Gives", () => {
  it("makes a Stamp goal at 20/10 affordable twice, and a Points Reward as many whole times as the balance covers", async () => {
    const { kape, ana } = await atKapeTayo();

    await give(kape, ana.code, [{ id: "iced-latte", qty: 12 }]);
    await give(kape, ana.code, [{ id: "iced-latte", qty: 8 }]);
    const { card } = (await lookup(kape, ana.code)).body;

    expect(card.goals).toMatchObject([
      { id: "balik-balik", count: 2, fill: 10 },
      { id: "latte-lover", count: 20, fill: 10 },
    ]);
    expect(card.points).toBe(100);
    expect(card.rewards).toMatchObject([
      { id: "balik-balik", name: "Free coffee", have: 2, need: 8, ready: false, affordable: 0 },
      { id: "latte-lover", name: "Free snack", have: 20, need: 0, ready: true, affordable: 2 },
      { id: "free-ensaymada", name: "Free ensaymada", have: 100, need: 0, ready: true, affordable: 5 },
      { id: "100-off", name: "₱100 off", have: 100, need: 0, ready: true, affordable: 1 },
    ]);
  });

  it("reaches the Member's Wallet too", async () => {
    const { kape, ana } = await atKapeTayo();

    await give(kape, ana.code, [{ id: "americano", qty: 2 }]);

    expect((await wallet(ana.token)).body.cards[0]).toMatchObject({
      goals: [{ count: 1 }, { count: 0 }],
      points: 8,
      rewards: [{ have: 1, need: 9 }, { have: 0, need: 10 }, { have: 8, need: 12 }, { have: 8, need: 52 }],
    });
  });
});

describe("POST /counter/redeems (Redeem)", () => {
  it("takes exactly the costs of several Rewards, the same Points Reward twice included, and carries extra Stamps over", async () => {
    const { kape, ana } = await atKapeTayo();
    await give(kape, ana.code, [{ id: "iced-latte", qty: 12 }]); // Latte Lover 12/10, 60 pts

    const res = await redeem(kape, ana.code, [
      { id: "latte-lover", qty: 1 },
      { id: "free-ensaymada", qty: 2 },
    ]);

    expect(res.status).toBe(201);
    expect(res.body.card.goals).toMatchObject([
      { id: "balik-balik", count: 1 },
      { id: "latte-lover", count: 2 },
    ]);
    expect(res.body.card.points).toBe(20);
  });

  it("logs a redeem activity with its Rewards, the Stamps used and the Points spent, and isn't a Visit", async () => {
    const { kape, ana } = await atKapeTayo();
    await give(kape, ana.code, [{ id: "iced-latte", qty: 12 }]); // Balik-Balik 1/10, Latte Lover 12/10, 60 pts

    const res = await redeem(kape, ana.code, [
      { id: "latte-lover", qty: 1 },
      { id: "free-ensaymada", qty: 2 },
    ]);

    expect(res.body.activity).toEqual({
      id: expect.any(String),
      kind: "redeem",
      at: expect.any(String),
      memberName: "Ana Cruz",
      rewards: [
        { id: "latte-lover", qty: 1 },
        { id: "free-ensaymada", qty: 2 },
      ],
      stampsUsed: { "latte-lover": 10 },
      pointsSpent: 40,
    });
    expect((await wallet(ana.token)).body.latestActivityId).toBe(res.body.activity.id);
    // Not a Visit: the every-Visit goal gets no Stamp.
    expect(res.body.card.goals[0]).toMatchObject({ id: "balik-balik", count: 1 });
  });

  it("gives a Stamp goal at 20/10 its Reward twice", async () => {
    const { kape, ana } = await atKapeTayo();
    await give(kape, ana.code, [{ id: "iced-latte", qty: 20 }]);

    const res = await redeem(kape, ana.code, [{ id: "latte-lover", qty: 2 }]);

    expect(res.status).toBe(201);
    expect(res.body.card.goals[1]).toMatchObject({ id: "latte-lover", count: 0 });
    expect(res.body.card.rewards[1]).toMatchObject({ have: 0, need: 10, ready: false, affordable: 0 });
  });

  it("refuses a Redeem beyond a balance and changes nothing, even when the other balance covers its part", async () => {
    const { kape, ana } = await atKapeTayo();
    await give(kape, ana.code, [{ id: "iced-latte", qty: 12 }]); // Latte Lover 12/10, 60 pts
    const before = await wallet(ana.token);

    const pointsShort = await redeem(kape, ana.code, [
      { id: "latte-lover", qty: 1 },
      { id: "free-ensaymada", qty: 4 }, // 80 pts
    ]);
    const stampsShort = await redeem(kape, ana.code, [{ id: "latte-lover", qty: 2 }]); // 20 Stamps

    expect(pointsShort.status).toBe(400);
    expect(stampsShort.status).toBe(400);
    expect((await wallet(ana.token)).body).toEqual(before.body);
  });

  it("never takes a balance below 0 when two Confirms land at once", async () => {
    const { kape, ana } = await atKapeTayo();
    await give(kape, ana.code, [{ id: "iced-latte", qty: 12 }]); // 60 pts

    const results = await Promise.all([
      redeem(kape, ana.code, [{ id: "100-off", qty: 1 }]),
      redeem(kape, ana.code, [{ id: "100-off", qty: 1 }]),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
    expect((await lookup(kape, ana.code)).body.card.points).toBe(0);
  });

  it("refuses an empty Redeem, and a Reward that isn't on the Program", async () => {
    const tsaa = await ownerOf("tsaa@sukipass.demo");
    const ana = await signUpMember();
    await addToWallet(ana.token, "tsaa-mo");
    await give(tsaa, ana.code, [{ id: "wintermelon", qty: 8 }]);

    expect((await redeem(tsaa, ana.code, [])).status).toBe(400);
    expect((await redeem(tsaa, ana.code, [{ id: "free-touch-up", qty: 1 }])).status).toBe(400);
    expect((await lookup(tsaa, ana.code)).body.card.goals[0]).toMatchObject({ count: 8 });
  });
});
