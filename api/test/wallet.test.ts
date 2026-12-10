import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { seed } from "../src/seed";

const app = createApp();

beforeEach(async () => {
  await seed();
});

/** Not the demo's Bea Santos, whom the seed gives Cards and history: a Member who starts with an empty Wallet. */
async function signUp(name = "Ana Cruz", mobile = "0918 000 1111") {
  const res = await request(app).post("/members").send({ name, mobile });
  return res.body.token as string;
}

const wallet = (token: string) => request(app).get("/me/wallet").set("Authorization", `Bearer ${token}`);

/** A Business's id, read off its Business page the way the web app gets it. */
async function businessId(slug: string) {
  return (await request(app).get(`/businesses/${slug}`)).body.id as string;
}

const addToWallet = (token: string, id: string) =>
  request(app).post("/me/cards").set("Authorization", `Bearer ${token}`).send({ businessId: id });

describe("POST /me/cards (Add to Wallet)", () => {
  it("creates a Card in the Card shape, with every Reward not ready and its full cost still needed", async () => {
    const token = await signUp();

    const res = await addToWallet(token, await businessId("gupit-kanto"));

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      business: {
        name: "Gupit Kanto",
        slug: "gupit-kanto",
        color: "#C8323C",
        shopType: "Barbershop",
        logo: expect.stringMatching(/^\/uploads\/logos\/.+\.svg$/),
      },
      goals: [{ name: "Suki Cuts", count: 0, fill: 10, reward: "Libreng gupit" }],
      points: 0,
    });
    expect(res.body.rewards).toMatchObject([
      { name: "Libreng gupit", kind: "stamps", have: 0, need: 10, ready: false, affordable: 0 },
      { name: "₱50 off", kind: "points", have: 0, need: 50, ready: false, affordable: 0 },
      { name: "Free hair wash", kind: "points", have: 0, need: 120, ready: false, affordable: 0 },
      { name: "Libreng gupit", kind: "points", have: 0, need: 300, ready: false, affordable: 0 },
    ]);
  });

  it("returns the same Card when called again, so the Wallet still holds one", async () => {
    const token = await signUp();
    const gupit = await businessId("gupit-kanto");
    const first = await addToWallet(token, gupit);

    const again = await addToWallet(token, gupit);

    expect(again.status).toBe(200);
    expect(again.body).toEqual(first.body);
    expect((await wallet(token)).body.cards).toHaveLength(1);
  });

  it("keeps one Card when Add to Wallet is double-tapped", async () => {
    const token = await signUp();
    const gupit = await businessId("gupit-kanto");

    const results = await Promise.all([addToWallet(token, gupit), addToWallet(token, gupit), addToWallet(token, gupit)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 200, 201]);
    expect((await wallet(token)).body.cards).toHaveLength(1);
  });

  it("keeps each Member's Cards apart", async () => {
    const ana = await signUp("Ana Cruz", "0918 000 1111");
    const carlo = await signUp("Carlo Reyes", "0918 222 3344");

    await addToWallet(ana, await businessId("gupit-kanto"));
    await addToWallet(carlo, await businessId("tsaa-mo"));

    expect((await wallet(ana)).body.cards.map((c: { business: { slug: string } }) => c.business.slug)).toEqual(["gupit-kanto"]);
    expect((await wallet(carlo)).body.cards.map((c: { business: { slug: string } }) => c.business.slug)).toEqual(["tsaa-mo"]);
  });

  it("gives 404 for a Business that doesn't exist, and 400 for an id that can't be one", async () => {
    const token = await signUp();

    expect((await addToWallet(token, "5eed0000000000000000ffff")).status).toBe(404);
    expect((await addToWallet(token, "not-an-id")).status).toBe(400);
  });

  it("gives 404 for a Business that hasn't finished onboarding", async () => {
    await request(app).post("/auth/signup").send({ email: "kape@example.com", password: "secret123" });
    const owner = await request(app).post("/auth/login").send({ email: "kape@example.com", password: "secret123" });
    const business = await request(app).get("/business").set("Authorization", `Bearer ${owner.body.token}`);

    const res = await addToWallet(await signUp(), business.body.id);

    expect(res.status).toBe(404);
  });
});

describe("GET /me/wallet", () => {
  it("returns the Member's name, code and Cards, newest first, in the Card shape", async () => {
    const signUpRes = await request(app).post("/members").send({ name: "Ana Cruz", mobile: "0918 000 1111" });
    const { token, code } = signUpRes.body;
    await addToWallet(token, await businessId("gupit-kanto"));
    await addToWallet(token, await businessId("tinta-ink-studio"));
    await addToWallet(token, await businessId("tsaa-mo"));

    const res = await wallet(token);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: "Ana Cruz", code, latestActivityId: null });
    expect(res.body.cards.map((c: { business: { name: string } }) => c.business.name)).toEqual([
      "Tsaa Mo",
      "Tinta Ink Studio",
      "Gupit Kanto",
    ]);
    const [tsaaMo, tinta] = res.body.cards;
    expect(tsaaMo).toMatchObject({
      business: { slug: "tsaa-mo", color: "#A68BD8", shopType: "Milk tea" },
      goals: [{ name: "Sip Suki", count: 0, fill: 8, reward: "Free large" }],
      points: null,
      rewards: [{ name: "Free large", kind: "stamps", have: 0, need: 8, ready: false, affordable: 0 }],
    });
    expect(tinta).toMatchObject({
      goals: [],
      points: 0,
      rewards: [
        { name: "Free touch-up", kind: "points", have: 0, need: 100, ready: false, affordable: 0 },
        { name: "₱500 off", kind: "points", have: 0, need: 250, ready: false, affordable: 0 },
      ],
    });
  });

  it("is empty for a Member with no Cards yet", async () => {
    const res = await wallet(await signUp());

    expect(res.status).toBe(200);
    expect(res.body.cards).toEqual([]);
  });
});
