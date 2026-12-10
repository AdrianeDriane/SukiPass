import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { seed } from "../src/seed";

const app = createApp();

const login = (email: string, password = "suki1234") => request(app).post("/auth/login").send({ email, password });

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
