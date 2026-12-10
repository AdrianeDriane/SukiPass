import { Router, type Request } from "express";
import { z } from "zod";
import { activityShape } from "../activity-shape";
import { requireRole } from "../auth";
import { cardShape } from "../card-shape";
import { give, redeem, type ScannedCard } from "../give-redeem";
import { HttpError, parseBody } from "../http-error";
import { Business, Card, Member } from "../models";

export const counterRoutes = Router();

/**
 * The signed-in owner's Business, the Member whose code was scanned or typed, and that Member's Card
 * here. Counter mode never creates a Card: a Member without one here gets a 404 that says how to join.
 */
async function scannedCard(req: Request, code: string): Promise<ScannedCard> {
  const business = await Business.findById(req.auth!.id);
  if (!business) throw new HttpError(401, "Sign in first");
  if (!business.program) throw new HttpError(409, "Finish onboarding first");

  const member = await Member.findOne({ code });
  if (!member) throw new HttpError(404, "No Member has that code. Check the 6 digits and try again.");
  const card = await Card.findOne({ member: member._id, business: business._id });
  if (!card) throw new HttpError(404, `No ${business.name} Card yet. Ask them to scan the Join QR.`);
  return { business, member, card };
}

// Finds a Member by the 6-digit code on their Card QR, scanned or typed, and their Card here.
counterRoutes.get("/counter/members/:code", requireRole("owner"), async (req, res) => {
  const { business, member, card } = await scannedCard(req, req.params.code as string);
  res.json({ name: member.name, code: member.code, card: cardShape(business, card) });
});

const code = z.string({ error: "Scan or type the Member's code" });
/** A list of ids, each with how many: the Items bought, or the Rewards taken. */
const countList = (what: string) =>
  z.array(
    z.object({
      id: z.string({ error: `Pick ${what}` }),
      qty: z.number({ error: "Use a whole number from 1" }).int("Use a whole number from 1").min(1, "Use a whole number from 1"),
    }),
  );

const giveBody = z.object({ code, items: countList("an Item") });

// Give: one Visit's Stamps and Points for the Items bought. 400 if it would earn nothing.
counterRoutes.post("/counter/visits", requireRole("owner"), async (req, res) => {
  const { code, items } = parseBody(giveBody, req.body);
  const scanned = await scannedCard(req, code);
  const given = await give(scanned, items);
  res.status(201).json({ activity: activityShape(given.activity), card: cardShape(scanned.business, given.card) });
});

const redeemBody = z.object({ code, rewards: countList("a Reward") });

// Redeem: one or more Rewards, the same Points Reward more than once included. Saved apart from a
// Give, and not a Visit.
counterRoutes.post("/counter/redeems", requireRole("owner"), async (req, res) => {
  const { code, rewards } = parseBody(redeemBody, req.body);
  const scanned = await scannedCard(req, code);
  const redeemed = await redeem(scanned, rewards);
  res.status(201).json({ activity: activityShape(redeemed.activity), card: cardShape(scanned.business, redeemed.card) });
});
