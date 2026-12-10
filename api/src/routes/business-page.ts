import { Router } from "express";
import { optionalRole } from "../auth";
import { cardShape, type CardShape } from "../card-shape";
import { HttpError } from "../http-error";
import { Business, Card } from "../models";
import { itemEarnings, programRewards, type Program } from "../program";

export const businessPageRoutes = Router();

// The public Business page: brand, Items with their price and what each earns, and Rewards. With a
// Member token it also carries that Member's Card here, or null if they haven't added it yet.
businessPageRoutes.get("/businesses/:slug", optionalRole("member"), async (req, res) => {
  const business = await Business.findOne({ slug: req.params.slug });
  if (!business?.program) throw new HttpError(404, "No Business at that address");
  const program = business.program as Program;

  let card: CardShape | null | undefined;
  if (req.auth) {
    const found = await Card.findOne({ member: req.auth.id, business: business._id });
    card = found && cardShape(business, found);
  }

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
    ...(card !== undefined && { card }),
  });
});
