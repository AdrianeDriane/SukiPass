import { Router, type Request } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { requireRole } from "../auth";
import { cardShape } from "../card-shape";
import { HttpError, parseBody } from "../http-error";
import { Activity, Business, Card, Member } from "../models";
import { MONGO_DUPLICATE_KEY } from "../mongo";

export const walletRoutes = Router();

/** The signed-in Member. A token whose Member is gone (wiped by a reseed) has to sign in again. */
async function signedInMember(req: Request) {
  const member = await Member.findById(req.auth!.id);
  if (!member) throw new HttpError(401, "Sign in again to open your Wallet");
  return member;
}

// The Wallet: the Member's name and code, their Cards newest first, and the latest activity id on
// any of their Cards, which the phone polls for newer Visits and Redeems after.
walletRoutes.get("/me/wallet", requireRole("member"), async (req, res) => {
  const member = await signedInMember(req);
  const [cards, latest] = await Promise.all([
    // Ids break a tie between Cards added in the same millisecond.
    Card.find({ member: member._id }).sort({ addedAt: -1, _id: -1 }),
    Activity.findOne({ member: member._id }, { _id: 1 }).sort({ _id: -1 }),
  ]);
  const businesses = await Business.find({ _id: { $in: cards.map((c) => c.business) } });
  const byId = new Map(businesses.map((b) => [b.id as string, b]));

  res.json({
    name: member.name,
    code: member.code,
    cards: cards.map((card) => cardShape(byId.get(String(card.business))!, card)),
    latestActivityId: latest?.id ?? null,
  });
});

const addToWalletBody = z.object({
  businessId: z.string().refine(isValidObjectId, "No Business with that id"),
});

// Add to Wallet. Safe to call twice: a Member has one Card per Business, and a second call returns it.
walletRoutes.post("/me/cards", requireRole("member"), async (req, res) => {
  const member = await signedInMember(req);
  const { businessId } = parseBody(addToWalletBody, req.body);
  const business = await Business.findById(businessId);
  if (!business?.program) throw new HttpError(404, "No Business with that id");

  const pair = { member: member._id, business: business._id };
  let card = await Card.findOne(pair);
  if (card) {
    res.json(cardShape(business, card));
    return;
  }
  try {
    card = await Card.create(pair);
  } catch (err) {
    // A double tap: the other request added it a moment ago.
    if ((err as { code?: number }).code !== MONGO_DUPLICATE_KEY) throw err;
    res.json(cardShape(business, (await Card.findOne(pair))!));
    return;
  }
  res.status(201).json(cardShape(business, card));
});
