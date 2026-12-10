import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

const app = createApp();

async function signUp(email = "kape@example.com") {
  const res = await request(app).post("/auth/signup").send({ email, password: "secret123" });
  return res.body.token as string;
}

async function cafePreset(token: string) {
  const res = await request(app).get("/presets").set("Authorization", `Bearer ${token}`);
  return res.body.find((p: { id: string }) => p.id === "cafe").program;
}

const onboard = (token: string, body: object) =>
  request(app).post("/business/onboarding").set("Authorization", `Bearer ${token}`).send(body);

describe("POST /business/onboarding", () => {
  it("saves the name, color and Program, after which the Business page is live", async () => {
    const token = await signUp();
    const program = await cafePreset(token);

    const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: "Kapé Tayo", slug: "kape-tayo", color: "#6B4226", onboarded: true });

    const business = await request(app).get("/business").set("Authorization", `Bearer ${token}`);
    expect(business.body).toMatchObject({ name: "Kapé Tayo", onboarded: true, program: { shopType: "Cafe" } });

    const login = await request(app).post("/auth/login").send({ email: "kape@example.com", password: "secret123" });
    expect(login.body.onboarded).toBe(true);

    const page = await request(app).get("/businesses/kape-tayo");
    expect(page.status).toBe(200);
    expect(page.body).toMatchObject({
      name: "Kapé Tayo",
      color: "#6B4226",
      shopType: "Cafe",
      goals: [
        { name: "Balik-Balik", fill: 10, reward: "Free coffee", everyVisit: true },
        { name: "Latte Lover", fill: 10, reward: "Free snack", everyVisit: false },
      ],
      items: [
        { name: "Iced Latte", price: 140, earns: { points: 5, goals: [{ name: "Latte Lover" }] } },
        { name: "Americano", price: 110, earns: { points: 4, goals: [] } },
        { name: "Ensaymada", price: 65, earns: { points: 2, goals: [] } },
        { name: "Ube pandesal", price: 25, earns: { points: 2, goals: [] } },
      ],
      rewards: [
        { name: "Free coffee", kind: "stamps", cost: 10 },
        { name: "Free snack", kind: "stamps", cost: 10 },
        { name: "Free ensaymada", kind: "points", cost: 20 },
        { name: "₱100 off", kind: "points", cost: 60 },
      ],
    });
  });

  it("saves the owner's edits to the preset", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    program.items[0] = { ...program.items[0], name: "Spanish Latte", price: 150, points: 6 };
    program.stampGoals = [{ ...program.stampGoals[0], fill: 8, reward: "Libreng kape" }];
    program.pointsRewards = [{ id: "free-pandesal", name: "Free pandesal", price: 10 }];

    await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });

    const page = await request(app).get("/businesses/kape-tayo");
    expect(page.body.items[0]).toMatchObject({ name: "Spanish Latte", price: 150, earns: { points: 6 } });
    expect(page.body.rewards).toMatchObject([
      { name: "Libreng kape", kind: "stamps", cost: 8 },
      { name: "Free pandesal", kind: "points", cost: 10 },
    ]);
  });
});

describe("a Program with Points off", () => {
  it("keeps no Point values or Points Rewards", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    program.pointsOn = false;

    const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });

    expect(res.status).toBe(200);
    expect(res.body.program.pointsRewards).toEqual([]);
    expect(res.body.program.items.map((i: { points: number | null }) => i.points)).toEqual([null, null, null, null]);
    const page = await request(app).get("/businesses/kape-tayo");
    expect(page.body.rewards.map((r: { kind: string }) => r.kind)).toEqual(["stamps", "stamps"]);
  });

  it("doesn't refuse Points fields the owner can't see, since they're dropped", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    program.pointsOn = false;
    program.items[0].points = 0; // a leftover the review hides once Points are off
    program.pointsRewards.push({ id: "half-done", name: "", price: null });

    const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });

    expect(res.status).toBe(200);
    expect(res.body.program.pointsRewards).toEqual([]);
  });
});

describe("refusing a Program that wouldn't work", () => {
  async function expectRefused(token: string, res: request.Response, path: string) {
    expect(res.status).toBe(400);
    expect(res.body.issues.map((i: { path: string }) => i.path)).toContain(path);
    const business = await request(app).get("/business").set("Authorization", `Bearer ${token}`);
    expect(business.body).toMatchObject({ onboarded: false, program: null, slug: null });
  }

  it("refuses more than 3 Stamp goals", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    const goal = program.stampGoals[0];
    program.stampGoals = ["a", "b", "c", "d"].map((id) => ({ ...goal, id, name: `Goal ${id}` }));

    const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });

    await expectRefused(token, res, "program.stampGoals");
  });

  it("refuses a Stamp goal that fills at anything but 6, 8, 10 or 12 Stamps", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    program.stampGoals[1].fill = 7;

    const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });

    await expectRefused(token, res, "program.stampGoals.1.fill");
  });

  it("refuses Points with no Points Rewards", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    program.pointsRewards = [];

    const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });

    await expectRefused(token, res, "program.pointsRewards");
  });

  it("refuses Points with more than 3 Points Rewards", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    program.pointsRewards = [1, 2, 3, 4].map((n) => ({ id: `r${n}`, name: `₱${n * 10} off`, price: n * 20 }));

    const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });

    await expectRefused(token, res, "program.pointsRewards");
  });

  it("refuses a Program with no Stamp goals and Points off, since it would earn nothing", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    program.stampGoals = [];
    program.pointsOn = false;

    const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });

    await expectRefused(token, res, "program");
  });

  it("refuses a chosen-Items Stamp goal with no Items, or with Items not on the Program", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    program.stampGoals[1].itemIds = [];

    const none = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });
    await expectRefused(token, none, "program.stampGoals.1.itemIds");

    program.stampGoals[1].itemIds = ["iced-latte", "deleted-item"];
    const unknown = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });
    await expectRefused(token, unknown, "program.stampGoals.1.itemIds");
  });

  it("refuses two Items, or two Rewards, with the same id", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    program.items[1].id = program.items[0].id;

    const items = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });
    await expectRefused(token, items, "program.items.1.id");

    const fixed = await cafePreset(token);
    fixed.pointsRewards[0].id = fixed.stampGoals[0].id;
    const rewards = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program: fixed });
    await expectRefused(token, rewards, "program.pointsRewards.0.id");
  });

  it("lists every refusal at once, not one round at a time", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    program.pointsRewards[1].price = null; // an emptied field
    program.stampGoals[1].itemIds = [];

    const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });

    await expectRefused(token, res, "program.pointsRewards.1.price");
    expect(res.body.issues.map((i: { path: string }) => i.path)).toContain("program.stampGoals.1.itemIds");
  });

  it("refuses a malformed Program with a 400, not a crash", async () => {
    const token = await signUp();
    const program = await cafePreset(token);

    for (const broken of [
      { ...program, items: "lots" },
      { ...program, stampGoals: [{ ...program.stampGoals[1], itemIds: null, fill: 7 }] },
      { ...program, pointsRewards: [null] },
      null,
    ]) {
      const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program: broken });
      expect(res.status, JSON.stringify(broken)?.slice(0, 80)).toBe(400);
    }
  });

  it("refuses a color that isn't #RRGGBB", async () => {
    const token = await signUp();
    const program = await cafePreset(token);

    const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "brown", program });

    await expectRefused(token, res, "color");
  });

  it("refuses a missing name", async () => {
    const token = await signUp();
    const program = await cafePreset(token);

    const res = await onboard(token, { name: "  ", logo: null, color: "#6B4226", program });

    await expectRefused(token, res, "name");
  });
});

describe("onboarding twice", () => {
  it("is refused once the Program is set, and the first Program stays", async () => {
    const token = await signUp();
    const program = await cafePreset(token);
    await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });

    const again = await onboard(token, {
      name: "Kapé Ulit",
      logo: null,
      color: "#C8323C",
      program: { ...program, stampGoals: [], pointsOn: true },
    });

    expect(again.status).toBe(409);
    const business = await request(app).get("/business").set("Authorization", `Bearer ${token}`);
    expect(business.body).toMatchObject({ name: "Kapé Tayo", slug: "kape-tayo", color: "#6B4226" });
    expect(business.body.program.stampGoals).toHaveLength(2);
  });
});

describe("the Business page's address", () => {
  it("adds -2 when the name's slug is taken, then -3", async () => {
    const first = await signUp("kape@example.com");
    const second = await signUp("kape2@example.com");
    const third = await signUp("kape3@example.com");
    const program = await cafePreset(first);

    const slugs = [];
    for (const token of [first, second, third]) {
      const res = await onboard(token, { name: "Kapé Tayo", logo: null, color: "#6B4226", program });
      slugs.push(res.body.slug);
    }

    expect(slugs).toEqual(["kape-tayo", "kape-tayo-2", "kape-tayo-3"]);
    expect((await request(app).get("/businesses/kape-tayo-2")).body.name).toBe("Kapé Tayo");
  });

  it("stays short enough to type, cut at a whole word", async () => {
    const token = await signUp();
    const program = await cafePreset(token);

    const res = await onboard(token, {
      name: "Kapé Tayo Coffee & Pastries ng QC",
      logo: null,
      color: "#6B4226",
      program,
    });

    expect(res.body.slug).toBe("kape-tayo-coffee");
  });
});
