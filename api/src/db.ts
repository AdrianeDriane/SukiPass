import mongoose from "mongoose";
import { config } from "./config";

export async function connectDb(uri = config.mongodbUri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
  // Build indexes up front so unique emails, slugs and codes hold from the first request.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
