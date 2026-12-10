import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { signToken } from "../auth";
import { HttpError, parseBody } from "../http-error";
import { Business } from "../models";

const signupBody = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email")),
  password: z.string().min(6, "Use at least 6 characters for the password"),
});

export const authRoutes = Router();

authRoutes.post("/auth/signup", async (req, res) => {
  const { email, password } = parseBody(signupBody, req.body);
  if (await Business.exists({ email })) {
    throw new HttpError(409, "That email already has a Business. Sign in instead.");
  }
  const business = await Business.create({ email, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: signToken("owner", business.id), onboarded: false });
});

const loginBody = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string(),
});

authRoutes.post("/auth/login", async (req, res) => {
  const { email, password } = parseBody(loginBody, req.body);
  const business = await Business.findOne({ email });
  if (!business || !(await bcrypt.compare(password, business.passwordHash))) {
    throw new HttpError(401, "Wrong email or password");
  }
  res.json({ token: signToken("owner", business.id), onboarded: business.program != null });
});
