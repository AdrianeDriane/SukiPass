import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { seed } from "../src/seed";

const app = createApp();

beforeEach(async () => {
  await seed();
});

describe("GET /businesses/:slug", () => {
  it("returns Gupit Kanto's brand, Items with price and what each earns, and Rewards", async () => {
    const res = await request(app).get("/businesses/gupit-kanto");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      name: "Gupit Kanto",
      slug: "gupit-kanto",
      color: "#C8323C",
      shopType: "Barbershop",
      logo: expect.stringMatching(/^\/uploads\/logos\/.+\.svg$/),
      pointsOn: true,
      goals: [{ name: "Suki Cuts", fill: 10, reward: "Libreng gupit", everyVisit: true }],
      items: [
        { name: "Haircut", price: 180, earns: { points: 15, goals: [] } },
        { name: "Shave", price: 120, earns: { points: 10, goals: [] } },
        { name: "Hair wash", price: 60, earns: { points: 5, goals: [] } },
      ],
      rewards: [
        { name: "Libreng gupit", kind: "stamps", cost: 10 },
        { name: "₱50 off", kind: "points", cost: 50 },
        { name: "Free hair wash", kind: "points", cost: 120 },
        { name: "Libreng gupit", kind: "points", cost: 300 },
      ],
    });
  });

  it("says which Items earn a chosen-Items Stamp goal, and no Points when Points are off", async () => {
    const res = await request(app).get("/businesses/tsaa-mo");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: "Tsaa Mo", color: "#A68BD8", pointsOn: false });
    expect(res.body.goals).toMatchObject([{ name: "Sip Suki", fill: 8, reward: "Free large", everyVisit: false }]);
    expect(res.body.items.length).toBeGreaterThanOrEqual(3);
    for (const item of res.body.items) {
      expect(item.price).toBeGreaterThan(0);
      expect(item.earns).toMatchObject({ points: null, goals: [{ name: "Sip Suki" }] });
    }
    expect(res.body.rewards).toMatchObject([{ name: "Free large", kind: "stamps", cost: 8 }]);
  });

  it("returns a Points-only Program with no Stamp goals", async () => {
    const res = await request(app).get("/businesses/tinta-ink-studio");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      name: "Tinta Ink Studio",
      color: "#232326",
      pointsOn: true,
      goals: [],
      rewards: [
        { name: "Free touch-up", kind: "points", cost: 100 },
        { name: "₱500 off", kind: "points", cost: 250 },
      ],
    });
    expect(res.body.items.map((i: { name: string; earns: { points: number } }) => [i.name, i.earns.points])).toEqual([
      ["Small tattoo", 50],
      ["Medium tattoo", 120],
      ["Touch-up", 20],
      ["Piercing", 30],
    ]);
  });

  it("leaves the Card out without a Member token", async () => {
    const res = await request(app).get("/businesses/gupit-kanto");

    expect(res.body).not.toHaveProperty("card");
  });

  it("includes the Member's Card, in the Card shape, with a Member token", async () => {
    const { token } = (await request(app).post("/members").send({ name: "Bea Santos", mobile: "0917 555 0123" })).body;
    const page = await request(app).get("/businesses/gupit-kanto");
    await request(app).post("/me/cards").set("Authorization", `Bearer ${token}`).send({ businessId: page.body.id });

    const res = await request(app).get("/businesses/gupit-kanto").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: "Gupit Kanto", items: expect.any(Array) });
    expect(res.body.card).toMatchObject({
      business: { name: "Gupit Kanto", slug: "gupit-kanto" },
      goals: [{ name: "Suki Cuts", count: 0, fill: 10 }],
      points: 0,
      rewards: [
        { name: "Libreng gupit", kind: "stamps", need: 10, ready: false },
        { name: "₱50 off", kind: "points", need: 50, ready: false },
        { name: "Free hair wash", kind: "points", need: 120, ready: false },
        { name: "Libreng gupit", kind: "points", need: 300, ready: false },
      ],
    });
  });

  it("says a signed-in Member has no Card here yet with a null Card", async () => {
    const { token } = (await request(app).post("/members").send({ name: "Bea Santos", mobile: "0917 555 0123" })).body;

    const res = await request(app).get("/businesses/gupit-kanto").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.card).toBeNull();
  });

  it("still shows the page, with no Card, for an owner token or a token that doesn't check out", async () => {
    const owner = await request(app).post("/auth/login").send({ email: "gupit@sukipass.demo", password: "suki1234" });

    for (const token of [owner.body.token, "not-a-token"]) {
      const res = await request(app).get("/businesses/gupit-kanto").set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body).not.toHaveProperty("card");
    }
  });

  it("gives 404 for an unknown slug", async () => {
    const res = await request(app).get("/businesses/no-such-shop");

    expect(res.status).toBe(404);
  });

  it("serves the Business's logo at its path", async () => {
    const page = await request(app).get("/businesses/gupit-kanto");

    const logo = await request(app).get(page.body.logo);

    expect(logo.status).toBe(200);
    expect(logo.headers["content-type"]).toMatch(/image\/svg\+xml/);
  });
});
