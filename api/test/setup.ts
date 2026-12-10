import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { config } from "../src/config";
import { connectDb, disconnectDb } from "../src/db";
import "../src/models";

beforeAll(async () => {
  if (!config.mongodbUri.endsWith("_test")) {
    throw new Error(`Refusing to run tests against ${config.mongodbUri}: use a *_test database.`);
  }
  await connectDb();
});

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await disconnectDb();
});
