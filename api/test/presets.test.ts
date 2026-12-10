import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

const app = createApp();

async function ownerToken() {
  const res = await request(app).post("/auth/signup").send({ email: "kape@example.com", password: "secret123" });
  return res.body.token as string;
}

describe("GET /presets", () => {
  it("returns the 4 presets, each with its Items' ₱ prices", async () => {
    const token = await ownerToken();

    const res = await request(app).get("/presets").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.map((p: { program: { shopType: string } }) => p.program.shopType)).toEqual([
      "Cafe",
      "Barbershop",
      "Tattoo studio",
      "Milk tea",
    ]);
    const cafe = res.body[0];
    expect(cafe).toMatchObject({
      id: "cafe",
      program: {
        items: [
          { name: "Iced Latte", price: 140, points: 5 },
          { name: "Americano", price: 110, points: 4 },
          { name: "Ensaymada", price: 65, points: 2 },
          { name: "Ube pandesal", price: 25, points: 2 },
        ],
        stampGoals: [
          { name: "Balik-Balik", earnedBy: "visit", fill: 10, reward: "Free coffee" },
          { name: "Latte Lover", earnedBy: "items", fill: 10, reward: "Free snack" },
        ],
        pointsOn: true,
        pointsRewards: [
          { name: "Free ensaymada", price: 20 },
          { name: "₱100 off", price: 60 },
        ],
      },
    });
    for (const preset of res.body) {
      for (const item of preset.program.items) expect(item.price, item.name).toBeGreaterThan(0);
    }
  });

  it("needs an owner sign-in", async () => {
    expect((await request(app).get("/presets")).status).toBe(401);
  });
});
