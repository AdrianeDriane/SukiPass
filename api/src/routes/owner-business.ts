import { Router } from "express";
import { requireRole } from "../auth";
import { HttpError } from "../http-error";
import { Business } from "../models";

export const ownerBusinessRoutes = Router();

// The owner's own Business with its Program. Read by Counter mode and onboarding.
ownerBusinessRoutes.get("/business", requireRole("owner"), async (req, res) => {
  const business = await Business.findById(req.auth!.id);
  if (!business) throw new HttpError(401, "Sign in first");
  res.json({
    id: business.id,
    email: business.email,
    name: business.name,
    slug: business.slug ?? null,
    logo: business.logo,
    color: business.color,
    program: business.program,
    onboarded: business.program != null,
  });
});
