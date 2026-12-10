import path from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { API_ROOT } from "../src/config";
import { createApp } from "../src/app";

const app = createApp();
const KAPE_LOGO = path.join(API_ROOT, "..", "demo", "kape-tayo-logo.svg");

async function signUp() {
  const res = await request(app).post("/auth/signup").send({ email: "kape@example.com", password: "secret123" });
  return res.body.token as string;
}

const upload = (token: string, file: Buffer | string, filename: string) =>
  request(app).post("/uploads/logos").set("Authorization", `Bearer ${token}`).attach("logo", file, filename);

describe("POST /uploads/logos", () => {
  it("stores the logo and serves it at the relative path it returns", async () => {
    const token = await signUp();

    const res = await upload(token, KAPE_LOGO, "kape-tayo-logo.svg");

    expect(res.status).toBe(201);
    expect(res.body.path).toMatch(/^\/uploads\/logos\/[\w-]+\.svg$/);
    const served = await request(app).get(res.body.path);
    expect(served.status).toBe(200);
    expect(served.headers["content-type"]).toMatch(/image\/svg\+xml/);
    expect(served.body.toString()).toContain('aria-label="Kapé Tayo"');
  });

  it("refuses a file that isn't an image", async () => {
    const token = await signUp();

    const res = await upload(token, Buffer.from("not a logo"), "notes.txt");

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/image/);
  });

  it("needs an owner sign-in", async () => {
    // No file attached: supertest closes its server as soon as the 401 lands, which would cut off a
    // file still being sent. A browser gets the 401 either way.
    const res = await request(app).post("/uploads/logos");

    expect(res.status).toBe(401);
  });
});

describe("onboarding with a logo", () => {
  const onboard = async (token: string, logo: string) => {
    const presets = await request(app).get("/presets").set("Authorization", `Bearer ${token}`);
    return request(app)
      .post("/business/onboarding")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Kapé Tayo", logo, color: "#6B4226", program: presets.body[0].program });
  };

  it("shows the uploaded logo on the Business page", async () => {
    const token = await signUp();
    const { path: logo } = (await upload(token, KAPE_LOGO, "kape-tayo-logo.svg")).body;

    expect((await onboard(token, logo)).status).toBe(200);

    const page = await request(app).get("/businesses/kape-tayo");
    expect(page.body.logo).toBe(logo);
    expect((await request(app).get(page.body.logo)).status).toBe(200);
  });

  it("refuses a logo that wasn't uploaded here", async () => {
    const token = await signUp();

    for (const logo of ["/uploads/logos/never-uploaded.png", "http://example.com/logo.png", "/uploads/../.env"]) {
      const res = await onboard(token, logo);
      expect(res.status, logo).toBe(400);
      expect(res.body.issues.map((i: { path: string }) => i.path), logo).toContain("logo");
    }
  });
});
