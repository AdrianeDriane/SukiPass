import { config } from "./config";
import { connectDb, disconnectDb } from "./db";
import { seed } from "./seed";

await connectDb();
await seed();
await disconnectDb();
console.log(
  `Seeded ${config.mongodbUri}: Gupit Kanto, Tinta Ink Studio and Tsaa Mo (password suki1234), Bea Santos (code 123456), and 4 weeks of Gupit Kanto history up to now.`,
);
