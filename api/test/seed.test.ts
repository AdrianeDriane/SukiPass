import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { seed } from "../src/seed";

const app = createApp();

const login = (email: string, password = "suki1234") => request(app).post("/auth/login").send({ email, password });

const as = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Bea signing in on the iPhone: her mobile again, typed another way, finds her seeded Wallet. */
async function signInBea() {
  const res = await request(app).post("/members").send({ name: "Bea", mobile: "+63 917 555 0123" });
  return res.body as { token: string; name: string; code: string };
}

const wallet = (memberToken: string) => request(app).get("/me/wallet").set(as(memberToken));

const ready = (card: { rewards: { name: string; ready: boolean }[] }) =>
  card.rewards.filter((r) => r.ready).map((r) => r.name);

/** Beat 5 at Gupit Kanto's counter: a Haircut for Bea, then a Redeem of Libreng gupit and ₱50 off. */
async function playBeat5(gupitToken: string) {
  const given = await request(app)
    .post("/counter/visits")
    .set(as(gupitToken))
    .send({ code: "123456", items: [{ id: "haircut", qty: 1 }] });
  const redeemed = await request(app)
    .post("/counter/redeems")
    .set(as(gupitToken))
    .send({
      code: "123456",
      rewards: [
        { id: "suki-cuts", qty: 1 },
        { id: "50-off", qty: 1 },
      ],
    });
  return { given, redeemed };
}

describe("Bea's seeded Wallet", () => {
  it("holds Gupit Kanto at Suki Cuts 9/10 and 35 pts, Tinta Ink Studio at 180 pts, and Tsaa Mo at Sip Suki 5/8", async () => {
    await seed();

    const bea = await signInBea();
    const res = await wallet(bea.token);

    expect(bea).toMatchObject({ name: "Bea Santos", code: "123456" });
    expect(res.body.name).toBe("Bea Santos");
    const [gupit, tinta, tsaa] = res.body.cards;
    expect(res.body.cards).toHaveLength(3);
    expect(gupit).toMatchObject({ business: { slug: "gupit-kanto" }, goals: [{ name: "Suki Cuts", count: 9, fill: 10 }], points: 35 });
    expect(tinta).toMatchObject({ business: { slug: "tinta-ink-studio" }, goals: [], points: 180 });
    expect(tsaa).toMatchObject({ business: { slug: "tsaa-mo" }, goals: [{ name: "Sip Suki", count: 5, fill: 8 }], points: null });
  });

  it("has only Tinta Ink Studio's Free touch-up ready, so READY first shows at Gupit Kanto with the 10th Stamp", async () => {
    await seed();

    const [gupit, tinta, tsaa] = (await wallet((await signInBea()).token)).body.cards;

    expect(ready(gupit)).toEqual([]);
    expect(ready(tinta)).toEqual(["Free touch-up"]);
    expect(ready(tsaa)).toEqual([]);
  });

  it("plays beat 5: a Haircut makes Libreng gupit and ₱50 off Ready together, and redeeming both leaves 0/10 and 0 pts", async () => {
    await seed();
    const { token: gupit } = (await login("gupit@sukipass.demo")).body;

    const { given, redeemed } = await playBeat5(gupit);

    expect(given.body.card).toMatchObject({ goals: [{ name: "Suki Cuts", count: 10 }], points: 50 });
    expect(ready(given.body.card)).toEqual(["Libreng gupit", "₱50 off"]);
    expect(redeemed.status).toBe(201);
    expect(redeemed.body.card).toMatchObject({ goals: [{ name: "Suki Cuts", count: 0, fill: 10 }], points: 0 });
    expect(ready(redeemed.body.card)).toEqual([]);
  });

  it("survives a reseed: Bea's token from before still opens the same Wallet, back in its starting state", async () => {
    await seed();
    const { token } = await signInBea();
    const before = await wallet(token);
    const { token: gupit } = (await login("gupit@sukipass.demo")).body;
    await request(app)
      .post("/counter/visits")
      .set(as(gupit))
      .send({ code: "123456", items: [{ id: "haircut", qty: 1 }] });

    await seed();
    const after = await wallet(token);

    expect(after.status).toBe(200);
    expect(after.body).toEqual({ ...before.body, latestActivityId: expect.any(String) });
    // The phone's poll from before the reseed is told to open the Wallet again.
    const poll = await request(app).get("/me/activities").query({ after: before.body.latestActivityId }).set(as(token));
    expect(poll.status).toBe(410);
  });

  it("never shows Bea's Wallet part-way through a reseed, so her phone can't take seeded history for new", async () => {
    await seed();
    const { token } = await signInBea();
    const before = (await wallet(token)).body.latestActivityId;

    // Her phone keeps reading the Wallet while the seed runs.
    let seeding = true;
    const reseed = seed().finally(() => {
      seeding = false;
    });
    const seen = new Set<string | null>();
    while (seeding) {
      const res = await wallet(token);
      if (res.status === 200) seen.add(res.body.latestActivityId);
    }
    await reseed;
    const after = (await wallet(token)).body.latestActivityId;

    seen.delete(before);
    seen.delete(after);
    expect([...seen]).toEqual([]);
  });
});

describe("npm run seed", () => {
  it("creates the three owner logins, already past onboarding", async () => {
    await seed();

    for (const email of ["gupit@sukipass.demo", "tinta@sukipass.demo", "tsaa@sukipass.demo"]) {
      const res = await login(email);
      expect(res.status, email).toBe(200);
      expect(res.body.onboarded, email).toBe(true);
    }
  });

  it("gives the same result twice, keeping ids so earlier tokens still work", async () => {
    await seed();
    const { token } = (await login("gupit@sukipass.demo")).body;
    const before = await request(app).get("/business").set("Authorization", `Bearer ${token}`);

    await seed();
    const after = await request(app).get("/business").set("Authorization", `Bearer ${token}`);

    expect(after.status).toBe(200);
    expect(after.body).toEqual(before.body);
    expect((await request(app).get("/businesses/tsaa-mo")).status).toBe(200);
  });

  it("wipes a Business that signed up since the last seed", async () => {
    await seed();
    await request(app).post("/auth/signup").send({ email: "kape@example.com", password: "secret123" });

    await seed();

    expect((await login("kape@example.com", "secret123")).status).toBe(401);
  });

  it("wipes Kapé Tayo, onboarded live, and its uploaded logo", async () => {
    await seed();
    const { token } = (await request(app).post("/auth/signup").send({ email: "kape@example.com", password: "secret123" }))
      .body;
    const auth = { Authorization: `Bearer ${token}` };
    const { path: logo } = (
      await request(app).post("/uploads/logos").set(auth).attach("logo", Buffer.from("<svg/>"), "kape.svg")
    ).body;
    const presets = await request(app).get("/presets").set(auth);
    await request(app)
      .post("/business/onboarding")
      .set(auth)
      .send({ name: "Kapé Tayo", logo, color: "#6B4226", program: presets.body[0].program });
    expect((await request(app).get("/businesses/kape-tayo")).status).toBe(200);
    expect((await request(app).get(logo)).status).toBe(200);

    await seed();

    expect((await request(app).get("/businesses/kape-tayo")).status).toBe(404);
    expect((await request(app).get(logo)).status).toBe(404);
    expect((await request(app).get("/businesses/gupit-kanto")).status).toBe(200);
  });
});

const dashboard = (ownerToken: string) => request(app).get("/business/dashboard").set(as(ownerToken));

type Dashboard = {
  tiles: { members: number; visits: number; stampsGiven: number; pointsGiven: number; rewardsRedeemed: number };
  visitsPerDay: { date: string; visits: number }[];
  feed: { id: string; kind: string; at: string; memberName: string }[];
};

describe("Gupit Kanto's seeded dashboard", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("holds 4 weeks of history: about 25 Members and 120 Visits, on nearly every day", async () => {
    await seed();
    const { token } = (await login("gupit@sukipass.demo")).body;

    const body: Dashboard = (await dashboard(token)).body;

    expect(body.tiles.members).toBe(25);
    const visits = body.visitsPerDay.reduce((sum, d) => sum + d.visits, 0);
    expect(visits).toBeGreaterThanOrEqual(110);
    expect(visits).toBeLessThanOrEqual(130);
    expect(body.visitsPerDay.filter((d) => d.visits === 0).length).toBeLessThanOrEqual(3);
  });

  it.each([
    ["just after midnight", 0, 1],
    ["in the morning", 8, 0],
    ["late at night", 23, 59],
  ])("shows Visits in the last 7 days and today, with nothing dated later, when the seed runs %s", async (_, hour, minute) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const now = new Date(2026, 11, 14, hour, minute);
    vi.setSystemTime(now);

    await seed();
    const { token } = (await login("gupit@sukipass.demo")).body;
    const body: Dashboard = (await dashboard(token)).body;

    expect(body.tiles.visits).toBeGreaterThan(10);
    expect(body.tiles.rewardsRedeemed).toBeGreaterThan(0);
    expect(body.visitsPerDay.at(-1)).toEqual({ date: "2026-12-14", visits: expect.any(Number) });
    expect(body.visitsPerDay.at(-1)!.visits).toBeGreaterThanOrEqual(2);
    expect(new Date(body.feed[0]!.at).getTime()).toBeLessThan(now.getTime());
  });

  it("plays beat 6: after beat 5's Give and Redeem for Bea, the tiles and the feed have moved", async () => {
    await seed();
    const { token: gupit } = (await login("gupit@sukipass.demo")).body;
    const before: Dashboard = (await dashboard(gupit)).body;

    await playBeat5(gupit);
    const after: Dashboard = (await dashboard(gupit)).body;

    expect(after.tiles).toEqual({
      members: before.tiles.members,
      visits: before.tiles.visits + 1,
      stampsGiven: before.tiles.stampsGiven + 1,
      pointsGiven: before.tiles.pointsGiven + 15,
      rewardsRedeemed: before.tiles.rewardsRedeemed + 2,
    });
    expect(after.visitsPerDay.at(-1)!.visits).toBe(before.visitsPerDay.at(-1)!.visits + 1);
    expect(after.feed.slice(0, 2)).toMatchObject([
      { kind: "redeem", memberName: "Bea Santos" },
      { kind: "visit", memberName: "Bea Santos" },
    ]);
    expect(after.feed.slice(2)).toEqual(before.feed.slice(0, 8));
  });
});
