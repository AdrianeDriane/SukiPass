import { Schema, model, type InferSchemaType } from "mongoose";

const cardSchema = new Schema({
  member: { type: Schema.Types.ObjectId, ref: "Member", required: true },
  business: { type: Schema.Types.ObjectId, ref: "Business", required: true },
  /** Stamp count per Stamp goal id. Extra Stamps carry over, so a count can pass the goal's fill. */
  stamps: { type: Map, of: Number, default: {} },
  points: { type: Number, default: 0 },
  addedAt: { type: Date, default: Date.now },
});
cardSchema.index({ member: 1, business: 1 }, { unique: true });

export type CardDoc = InferSchemaType<typeof cardSchema>;
export const Card = model("Card", cardSchema, "cards");
