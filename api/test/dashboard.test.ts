import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { seed } from "../src/seed";

const app = createApp();

const as = (token: string) => ({ Authorization: `Bearer ${token}` });

/** A Wednesday afternoon, local time: "now" for every test here. */
const TODAY = { year: 2026, month: 2, day: 18 };

/** Sets the clock to `days` days before today at hour:minute, so the next request happens then. */
const clock = (days: number, hour = 15, minute = 0) =>
  vi.setSystemTime(new Date(TODAY.year, TODAY.month, TODAY.day - days, hour, minute));

beforeEach(async () => {
  // The seeded Businesses and their history are here too, so each test also checks that a dashboard
  // counts only its own Business.
  await seed();
  // Only Date is faked: timers and the database driver keep running.
  vi.useFakeTimers({ toFake: ["Date"] });
  clock(0);
});

afterEach(() => {
  vi.useRealTimers();
});

/** Kapé Tayo, onboarded live from the Cafe preset, with no history. Returns its owner token. */
async function onboardKapeTayo() {
  const { token } = (await request(app).post("/auth/signup").send({ email: "kape@example.com", password: "secret123" }))
    .body;
  const presets = await request(app).get("/presets").set(as(token));
  const program = presets.body.find((p: { id: string }) => p.id === "cafe").program;
  await request(app).post("/business/onboarding").set(as(token)).send({ name: "Kapé Tayo", logo: null, color: "#6B4226", program });
  return token as string;
}

/** Signs a Member up (or Bea back in) and adds Kapé Tayo's Card to their Wallet. Returns their code. */
async function joinKapeTayo(name: string, mobile: string) {
  const { token, code } = (await request(app).post("/members").send({ name, mobile })).body;
  const { id } = (await request(app).get("/businesses/kape-tayo")).body;
  await request(app).post("/me/cards").set(as(token)).send({ businessId: id });
  return code as string;
}

type Count = { id: string; qty: number };

const give = (owner: string, code: string, items: Count[]) =>
  request(app).post("/counter/visits").set(as(owner)).send({ code, items });

const redeem = (owner: string, code: string, rewards: Count[]) =>
  request(app).post("/counter/redeems").set(as(owner)).send({ code, rewards });

const dashboard = (owner: string) => request(app).get("/business/dashboard").set(as(owner));

/**
 * Kapé Tayo with 3 Members (Bea, who also holds seeded Cards elsewhere, Ana and Carlo) and Visits
 * and a Redeem spread over the last 4 weeks.
 */
async function kapeTayoWithHistory() {
  const kape = await onboardKapeTayo();
  const bea = await joinKapeTayo("Bea", "0917 555 0123");
  const ana = await joinKapeTayo("Ana Cruz", "0918 000 1111");
  const carlo = await joinKapeTayo("Carlo Reyes", "0918 222 3344");

  clock(10, 10);
  await give(kape, ana, [{ id: "iced-latte", qty: 2 }]);
  clock(7, 19);
  await give(kape, carlo, [{ id: "americano", qty: 1 }]);
  clock(6, 9);
  await give(kape, ana, [
    { id: "iced-latte", qty: 1 },
    { id: "ensaymada", qty: 1 },
  ]); // +1 Balik-Balik, +1 Latte Lover, +7 pts
  clock(2, 11);
  await give(kape, carlo, [{ id: "iced-latte", qty: 12 }]); // +1 Balik-Balik, +12 Latte Lover, +60 pts
  clock(2, 11, 5);
  await redeem(kape, carlo, [
    { id: "latte-lover", qty: 1 },
    { id: "free-ensaymada", qty: 2 },
  ]);
  clock(0, 11);
  await give(kape, bea, [{ id: "americano", qty: 1 }]); // +1 Balik-Balik, +4 pts
  clock(0);
  return kape;
}

describe("GET /business/dashboard", () => {
  it("counts the Members, and the Visits, Stamps, Points and Rewards redeemed of the last 7 days, today included", async () => {
    const kape = await kapeTayoWithHistory();

    const res = await dashboard(kape);

    expect(res.status).toBe(200);
    expect(res.body.tiles).toEqual({
      members: 3,
      visits: 3,
      stampsGiven: 16,
      pointsGiven: 71,
      rewardsRedeemed: 3,
    });
  });

  it("rolls the 7 days on with the date", async () => {
    const kape = await kapeTayoWithHistory();

    clock(-4); // 4 days later, only the Visit 2 days ago and today's are still within the last 7 days.
    const res = await dashboard(kape);

    expect(res.body.tiles).toEqual({ members: 3, visits: 2, stampsGiven: 14, pointsGiven: 64, rewardsRedeemed: 3 });
  });

  it("doesn't count a Redeem as a Visit", async () => {
    const kape = await onboardKapeTayo();
    const ana = await joinKapeTayo("Ana Cruz", "0918 000 1111");
    await give(kape, ana, [{ id: "iced-latte", qty: 4 }]); // 20 pts

    await redeem(kape, ana, [{ id: "free-ensaymada", qty: 1 }]);
    const res = await dashboard(kape);

    expect(res.body.tiles).toMatchObject({ visits: 1, rewardsRedeemed: 1 });
  });

  it("charts the Visits of each of the 28 days ending today, oldest first", async () => {
    const kape = await kapeTayoWithHistory();
    clock(28, 18);
    await give(kape, await joinKapeTayo("Dina Lim", "0918 333 4455"), [{ id: "americano", qty: 1 }]); // a day too old
    clock(27, 10);
    await give(kape, await joinKapeTayo("Dina Lim", "0918 333 4455"), [{ id: "americano", qty: 1 }]);
    clock(0);

    const { visitsPerDay } = (await dashboard(kape)).body;

    expect(visitsPerDay).toHaveLength(28);
    expect(visitsPerDay[0]).toEqual({ date: "2026-02-19", visits: 1 });
    expect(visitsPerDay[27]).toEqual({ date: "2026-03-18", visits: 1 });
    expect(visitsPerDay.filter((d: { visits: number }) => d.visits > 0)).toEqual([
      { date: "2026-02-19", visits: 1 },
      { date: "2026-03-08", visits: 1 },
      { date: "2026-03-11", visits: 1 },
      { date: "2026-03-12", visits: 1 },
      { date: "2026-03-16", visits: 1 }, // and a Redeem, which isn't a Visit
      { date: "2026-03-18", visits: 1 },
    ]);
  });

  it("feeds the 10 newest Visits and Redeems, newest first, each in the activity shape", async () => {
    const kape = await kapeTayoWithHistory();
    const ana = await joinKapeTayo("Ana Cruz", "0918 000 1111");
    const newest: string[] = [];
    for (let i = 0; i < 9; i++) {
      clock(0, 12, i);
      newest.unshift((await give(kape, ana, [{ id: "ube-pandesal", qty: 1 }])).body.activity.id);
    }
    clock(0, 12, 30);
    const redeemed = await redeem(kape, ana, [{ id: "balik-balik", qty: 1 }]);
    newest.unshift(redeemed.body.activity.id);
    clock(0, 13);

    const { feed } = (await dashboard(kape)).body;

    expect(feed.map((a: { id: string }) => a.id)).toEqual(newest);
    expect(feed[0]).toEqual(redeemed.body.activity);
    expect(feed[1]).toMatchObject({ kind: "visit", memberName: "Ana Cruz", items: [{ id: "ube-pandesal", qty: 1 }] });
  });

  it("is only for owners", async () => {
    const { token } = (await request(app).post("/members").send({ name: "Bea", mobile: "0917 555 0123" })).body;

    expect((await dashboard(token)).status).toBe(403);
    expect((await request(app).get("/business/dashboard")).status).toBe(401);
  });
});
