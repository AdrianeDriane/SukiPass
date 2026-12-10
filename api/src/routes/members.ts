import { randomInt } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { signToken } from "../auth";
import { parseBody } from "../http-error";
import { Member } from "../models";
import { MONGO_DUPLICATE_KEY } from "../mongo";

export const memberRoutes = Router();

const MOBILE_HINT = "Enter your mobile number, like 0917 555 0123";

/**
 * A Philippine mobile number as people type it ("0917 555 0123", "+63 917 555 0123", "+639175550123")
 * in the one stored form, 09XXXXXXXXX.
 */
const mobile = z
  .string({ error: MOBILE_HINT })
  .transform((s) => s.replace(/[\s().-]/g, "").replace(/^\+?63(?=9)/, "0"))
  .pipe(z.string().regex(/^09\d{9}$/, MOBILE_HINT));

const signUpBody = z.object({
  name: z.string({ error: "Enter your name" }).trim().min(1, "Enter your name").max(40, "Keep your name under 40 characters"),
  mobile,
});

const memberJson = (member: { id: string; name: string; code: string }) => ({
  token: signToken("member", member.id),
  name: member.name,
  code: member.code,
});

// Signs a Member up, or signs them back in if the mobile number already has a Member, keeping the
// name they first gave. There's no OTP: the mobile alone finds the Wallet.
memberRoutes.post("/members", async (req, res) => {
  const { name, mobile } = parseBody(signUpBody, req.body);
  for (;;) {
    const existing = await Member.findOne({ mobile });
    if (existing) {
      res.json(memberJson(existing));
      return;
    }
    try {
      const member = await Member.create({ name, mobile, code: String(randomInt(100000, 1000000)) });
      res.status(201).json(memberJson(member));
      return;
    } catch (err) {
      // The code was taken, or the same mobile signed up a moment ago (a double tap): go round again,
      // which draws a new code or signs that Member in.
      if ((err as { code?: number }).code !== MONGO_DUPLICATE_KEY) throw err;
    }
  }
});
