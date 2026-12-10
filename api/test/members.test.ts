import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

const app = createApp();

const signUp = (name: string, mobile: string) => request(app).post("/members").send({ name, mobile });

describe("POST /members", () => {
  it("signs a new Member up with a 6-digit code and returns the Member token", async () => {
    const res = await signUp("Bea Santos", "09175550123");

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ token: expect.any(String), name: "Bea Santos", code: expect.stringMatching(/^\d{6}$/) });
  });

  it.each(["0917 555 0123", "+63 917 555 0123", "+639175550123", "0917-555-0123"])(
    "signs the same Member back in from %s, keeping the stored name and code",
    async (mobile) => {
      const first = await signUp("Bea Santos", "09175550123");

      const again = await signUp("Beatrice", mobile);

      expect(again.status).toBe(200);
      expect(again.body).toMatchObject({ token: expect.any(String), name: "Bea Santos", code: first.body.code });
    },
  );

  it("gives every Member their own code", async () => {
    const codes = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const res = await signUp(`Member ${i}`, `0917000${String(i).padStart(4, "0")}`);
      expect(res.status).toBe(201);
      codes.add(res.body.code);
    }

    expect(codes.size).toBe(30);
  });

  it.each(["12345", "0917 555 012", "0817 555 0123", "+1 917 555 0123", ""])("refuses %j as a mobile number", async (mobile) => {
    const res = await signUp("Bea Santos", mobile);

    expect(res.status).toBe(400);
    expect(res.body.issues).toMatchObject([{ path: "mobile" }]);
  });

  it("refuses a blank name", async () => {
    const res = await signUp("  ", "0917 555 0123");

    expect(res.status).toBe(400);
    expect(res.body.issues).toMatchObject([{ path: "name" }]);
  });
});
