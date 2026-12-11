import { Schema, model, type InferSchemaType } from "mongoose";

const countSchema = new Schema(
  { id: { type: String, required: true }, qty: { type: Number, required: true } },
  { _id: false },
);

// The single activity log: Visits and Redeems. Joining isn't logged.
// Ids sort by creation time, so "after this id" finds the newer entries.
const activitySchema = new Schema({
  kind: { type: String, enum: ["visit", "redeem"], required: true },
  business: { type: Schema.Types.ObjectId, ref: "Business", required: true },
  card: { type: Schema.Types.ObjectId, ref: "Card", required: true },
  member: { type: Schema.Types.ObjectId, ref: "Member", required: true },
  memberName: { type: String, required: true },
  at: { type: Date, default: Date.now },
  /**
   * The Card's Stamps and Points just after this activity, so the phone's poll can show each
   * activity with the Card as it left it, even when several land in one poll.
   */
  cardAfter: {
    type: new Schema(
      { stamps: { type: Map, of: Number, default: {} }, points: { type: Number, default: 0 } },
      { _id: false },
    ),
    required: true,
  },

  // visit
  items: { type: [countSchema], default: undefined },
  stampsAdded: { type: Map, of: Number, default: undefined },
  pointsAdded: { type: Number, default: undefined },

  // redeem
  rewards: { type: [countSchema], default: undefined },
  stampsUsed: { type: Map, of: Number, default: undefined },
  pointsSpent: { type: Number, default: undefined },
});
activitySchema.index({ business: 1, at: -1 });
// The Wallet's latest activity id, and the phone's poll for newer ones.
activitySchema.index({ member: 1, _id: -1 });

export type ActivityDoc = InferSchemaType<typeof activitySchema>;
export const Activity = model("Activity", activitySchema, "activities");
