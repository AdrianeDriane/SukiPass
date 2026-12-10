import { Schema, model, type InferSchemaType } from "mongoose";

const memberSchema = new Schema({
  name: { type: String, required: true, trim: true },
  /** Normalised to 09XXXXXXXXX. */
  mobile: { type: String, required: true, unique: true },
  /** 6 digits, shown on every Card QR. */
  code: { type: String, required: true, unique: true },
  joinedAt: { type: Date, default: Date.now },
});

export type MemberDoc = InferSchemaType<typeof memberSchema>;
export const Member = model("Member", memberSchema, "members");
