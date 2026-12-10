import { Router } from "express";
import { HttpError } from "../http-error";
import { Business } from "../models";
import { itemEarnings, programRewards, type Program } from "../program";

export const businessPageRoutes = Router();

// The public Business page: brand, Items with their price and what each earns, and Rewards.
businessPageRoutes.get("/businesses/:slug", async (req, res) => {
  const business = await Business.findOne({ slug: req.params.slug });
  if (!business?.program) throw new HttpError(404, "No Business at that address");
  const program = business.program as Program;

  res.json({
    id: business.id,
    name: business.name,
    slug: business.slug,
    logo: business.logo,
    color: business.color,
    shopType: program.shopType,
    goals: program.stampGoals.map((g) => ({
      id: g.id,
      name: g.name,
      fill: g.fill,
      reward: g.reward,
      everyVisit: g.earnedBy === "visit",
    })),
    pointsOn: program.pointsOn,
    items: itemEarnings(program),
    rewards: programRewards(program),
  });
});
