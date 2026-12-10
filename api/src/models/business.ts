import { Schema, model, type InferSchemaType } from "mongoose";

const itemSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    points: { type: Number, default: null },
  },
  { _id: false },
);

const stampGoalSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    earnedBy: { type: String, enum: ["visit", "items"], required: true },
    itemIds: { type: [String], default: [] },
    fill: { type: Number, required: true },
    reward: { type: String, required: true },
  },
  { _id: false },
);

const pointsRewardSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
  },
  { _id: false },
);

const programSchema = new Schema(
  {
    shopType: { type: String, required: true },
    items: { type: [itemSchema], default: [] },
    stampGoals: { type: [stampGoalSchema], default: [] },
    pointsOn: { type: Boolean, required: true },
    pointsRewards: { type: [pointsRewardSchema], default: [] },
  },
  { _id: false },
);

// The person running a Business *is* the Business: there's no separate owners collection.
const businessSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  // Set at onboarding. Sparse, so Businesses that haven't onboarded don't collide on "no slug".
  slug: { type: String, unique: true, sparse: true },
  name: { type: String, default: null },
  /** Relative path such as /uploads/logos/abc.png. Never a full URL. */
  logo: { type: String, default: null },
  color: { type: String, default: null },
  /** Empty until onboarding. */
  program: { type: programSchema, default: null },
  createdAt: { type: Date, default: Date.now },
});

export type BusinessDoc = InferSchemaType<typeof businessSchema>;
export const Business = model("Business", businessSchema, "businesses");
