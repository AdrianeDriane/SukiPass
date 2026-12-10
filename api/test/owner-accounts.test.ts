import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

const app = createApp();

describe("owner sign-up", () => {
  it("creates a Business with no Program and returns the owner token", async () => {
    const res = await request(app)
      .post("/auth/signup")
      .send({ email: "kape@example.com", password: "secret123" });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.onboarded).toBe(false);
  });
});

describe("owner sign-in", () => {
  it("returns the owner token and that onboarding isn't done yet", async () => {
    await request(app).post("/auth/signup").send({ email: "kape@example.com", password: "secret123" });

    const res = await request(app)
      .post("/auth/login")
      .send({ email: "kape@example.com", password: "secret123" });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.onboarded).toBe(false);
  });
});

describe("refusing a sign-in", () => {
  it("refuses a wrong password", async () => {
    await request(app).post("/auth/signup").send({ email: "kape@example.com", password: "secret123" });

    const res = await request(app)
      .post("/auth/login")
      .send({ email: "kape@example.com", password: "wrong-one" });

    expect(res.status).toBe(401);
    expect(res.body.token).toBeUndefined();
  });

  it("refuses an email with no Business", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "nobody@example.com", password: "secret123" });

    expect(res.status).toBe(401);
  });
});

describe("GET /business", () => {
  it("returns the signed-in owner's own Business", async () => {
    const kape = await request(app).post("/auth/signup").send({ email: "kape@example.com", password: "secret123" });
    const gupit = await request(app).post("/auth/signup").send({ email: "gupit@example.com", password: "secret123" });

    const asKape = await request(app).get("/business").set("Authorization", `Bearer ${kape.body.token}`);
    const asGupit = await request(app).get("/business").set("Authorization", `Bearer ${gupit.body.token}`);

    expect(asKape.status).toBe(200);
    expect(asKape.body).toMatchObject({ email: "kape@example.com", onboarded: false, program: null });
    expect(asGupit.body).toMatchObject({ email: "gupit@example.com", onboarded: false });
    expect(asKape.body.passwordHash).toBeUndefined();
  });

  it("needs a sign-in", async () => {
    expect((await request(app).get("/business")).status).toBe(401);
    expect((await request(app).get("/business").set("Authorization", "Bearer not-a-token")).status).toBe(401);
  });
});

describe("signing up twice", () => {
  it("refuses an email that already has a Business", async () => {
    await request(app).post("/auth/signup").send({ email: "kape@example.com", password: "secret123" });

    const res = await request(app).post("/auth/signup").send({ email: "Kape@Example.com ", password: "other123" });

    expect(res.status).toBe(409);
  });
});
