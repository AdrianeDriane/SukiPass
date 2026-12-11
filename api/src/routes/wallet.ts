import { Router, type Request } from "express";
import { isValidObjectId, type Types } from "mongoose";
import { z } from "zod";
import { activityShape, balanceBefore } from "../activity-shape";
import { requireRole } from "../auth";
import { cardShape } from "../card-shape";
import { HttpError, parseBody } from "../http-error";
import { Activity, Business, Card, Member } from "../models";
import { isDuplicateKey } from "../mongo";

export const walletRoutes = Router();

/** The signed-in Member. A token whose Member is gone (wiped by a reseed) has to sign in again. */
async function signedInMember(req: Request) {
  const member = await Member.findById(req.auth!.id);
  if (!member) throw new HttpError(401, "Sign in again to open your Wallet");
  return member;
}

/** Looks up the Businesses behind some Cards or activities: `businessOf(x)` gives the one x belongs to. */
async function businessesOf(docs: { business: Types.ObjectId }[]) {
  const businesses = await Business.find({ _id: { $in: docs.map((d) => d.business) } });
  const byId = new Map(businesses.map((b) => [b.id as string, b]));
  return (doc: { business: Types.ObjectId }) => byId.get(String(doc.business))!;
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
  const businessOf = await businessesOf(cards);

  res.json({
    name: member.name,
    code: member.code,
    cards: cards.map((card) => cardShape(businessOf(card), card)),
    latestActivityId: latest?.id ?? null,
  });
});

const activitiesQuery = z.object({
  after: z.string().refine(isValidObjectId, "That isn't an activity id").optional(),
});

// The phone's poll, every second: the Visits and Redeems on the Member's Cards after the given
// activity id (all of them without one), oldest first. Each comes with its updated Card, and the Card
// as it was before, so the phone can see which Rewards it made ready without doing Reward maths.
// An id that isn't one of the Member's activities gets 410: a reseed wiped it, and any history the
// seed wrote is newer, so the phone starts again from GET /me/wallet rather than replay it all.
walletRoutes.get("/me/activities", requireRole("member"), async (req, res) => {
  const member = await signedInMember(req);
  const { after } = parseBody(activitiesQuery, req.query);
  if (after && !(await Activity.exists({ _id: after, member: member._id }))) {
    throw new HttpError(410, "Your Wallet changed. Open it again.");
  }
  const activities = await Activity.find({ member: member._id, ...(after && { _id: { $gt: after } }) }).sort({ _id: 1 });
  const businessOf = await businessesOf(activities);

  res.json(
    activities.map((activity) => {
      const business = businessOf(activity);
      return {
        activity: activityShape(activity),
        before: cardShape(business, balanceBefore(activity)),
        card: cardShape(business, activity.cardAfter),
      };
    }),
  );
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
    if (!isDuplicateKey(err)) throw err;
    res.json(cardShape(business, (await Card.findOne(pair))!));
    return;
  }
  res.status(201).json(cardShape(business, card));
});
