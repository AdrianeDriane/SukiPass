import { Router } from "express";
import { z } from "zod";
import { requireRole } from "../auth";
import { HttpError, parseBody } from "../http-error";
import { Business } from "../models";
import { PRESETS } from "../presets";
import { programInput } from "../program";
import { slugify } from "../slug";
import { isUploadedLogo, receiveLogo } from "../uploads";
import { ownerBusinessJson } from "./owner-business";

export const onboardingRoutes = Router();

// Uploads a logo to the API's disk and returns its relative path, which onboarding then saves.
onboardingRoutes.post("/uploads/logos", requireRole("owner"), async (req, res) => {
  res.status(201).json({ path: await receiveLogo(req, res) });
});

// The 4 Program presets for onboarding's type picker, with their Items' ₱ prices.
onboardingRoutes.get("/presets", requireRole("owner"), (_req, res) => {
  res.json(Object.entries(PRESETS).map(([id, program]) => ({ id, program })));
});

const onboardingBody = z.object({
  name: z.string().trim().min(1, "Enter your Business's name").max(40, "Keep the name under 40 characters"),
  /** The path POST /uploads/logos returned, or null for none: the Card then shows the name's initials. */
  logo: z.string().refine(isUploadedLogo, "Upload the logo again").nullable(),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i, "Pick a color as #RRGGBB")
    .transform((c) => c.toUpperCase()),
  program: programInput,
});

/** The error code MongoDB gives when a unique index, here the slug, is already taken. */
const MONGO_DUPLICATE_KEY = 11000;
const PROGRAM_ALREADY_SET = "Your Program is already set. It can't change once onboarding is done.";

// Checks and saves the name, logo, color and Program in one go, and sets the slug from the name.
// Refused once the Program is set, so Members' Cards never change rules under them.
onboardingRoutes.post("/business/onboarding", requireRole("owner"), async (req, res) => {
  const current = await Business.findById(req.auth!.id);
  if (!current) throw new HttpError(401, "Sign in first");
  if (current.program) throw new HttpError(409, PROGRAM_ALREADY_SET);

  const { name, logo, color, program } = parseBody(onboardingBody, req.body);
  const base = slugify(name) || "shop";
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (await Business.exists({ slug })) continue;
    try {
      // Only a Business with no Program matches, so two saves at once can't both land.
      const business = await Business.findOneAndUpdate(
        { _id: current._id, program: null },
        { $set: { name, logo, color, program, slug } },
        { returnDocument: "after" },
      );
      if (!business) throw new HttpError(409, PROGRAM_ALREADY_SET);
      res.json(ownerBusinessJson(business));
      return;
    } catch (err) {
      // Another Business took this slug since the check: try the next one.
      if ((err as { code?: number }).code !== MONGO_DUPLICATE_KEY) throw err;
    }
  }
});
