import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { seed } from "../src/seed";

const app = createApp();

let ownerToken: string;
let memberToken: string;
let gupitId: string;

beforeEach(async () => {
  await seed();
  ownerToken = (await request(app).post("/auth/login").send({ email: "gupit@sukipass.demo", password: "suki1234" })).body.token;
  memberToken = (await request(app).post("/members").send({ name: "Ana Cruz", mobile: "0918 000 1111" })).body.token;
  gupitId = (await request(app).get("/businesses/gupit-kanto")).body.id;
});

const as = (token: string) => ({ Authorization: `Bearer ${token}` });

describe("roles", () => {
  it("refuses a Member token on owner routes", async () => {
    const auth = as(memberToken);

    expect((await request(app).get("/business").set(auth)).status).toBe(403);
    expect((await request(app).get("/presets").set(auth)).status).toBe(403);
    expect((await request(app).post("/business/onboarding").set(auth).send({})).status).toBe(403);
    expect((await request(app).post("/uploads/logos").set(auth)).status).toBe(403);
  });

  it("refuses a Member token on Counter routes", async () => {
    const auth = as(memberToken);
    const { code } = (await request(app).post("/members").send({ name: "Ana Cruz", mobile: "0918 000 1111" })).body;

    expect((await request(app).get(`/counter/members/${code}`).set(auth)).status).toBe(403);
    expect((await request(app).post("/counter/visits").set(auth).send({ code, items: [] })).status).toBe(403);
    expect((await request(app).post("/counter/redeems").set(auth).send({ code, rewards: [] })).status).toBe(403);
  });

  it("asks for a sign-in on Counter routes with no token", async () => {
    expect((await request(app).get("/counter/members/123456")).status).toBe(401);
    expect((await request(app).post("/counter/visits").send({ code: "123456", items: [] })).status).toBe(401);
    expect((await request(app).post("/counter/redeems").send({ code: "123456", rewards: [] })).status).toBe(401);
  });

  it("refuses an owner token on Member routes", async () => {
    const auth = as(ownerToken);

    expect((await request(app).get("/me/wallet").set(auth)).status).toBe(403);
    expect((await request(app).post("/me/cards").set(auth).send({ businessId: gupitId })).status).toBe(403);
    expect((await request(app).get("/me/activities").set(auth)).status).toBe(403);
  });

  it("asks for a sign-in on Member routes with no token", async () => {
    expect((await request(app).get("/me/wallet")).status).toBe(401);
    expect((await request(app).post("/me/cards").send({ businessId: gupitId })).status).toBe(401);
    expect((await request(app).get("/me/activities")).status).toBe(401);
  });

  it("asks a Member to sign in again once a reseed has wiped them", async () => {
    await seed();

    expect((await request(app).get("/me/wallet").set(as(memberToken))).status).toBe(401);
    expect((await request(app).post("/me/cards").set(as(memberToken)).send({ businessId: gupitId })).status).toBe(401);
    expect((await request(app).get("/me/activities").set(as(memberToken))).status).toBe(401);
  });
});
