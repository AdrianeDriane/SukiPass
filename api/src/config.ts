import { existsSync } from "node:fs";
import path from "node:path";

export const API_ROOT = path.resolve(import.meta.dirname, "..");

// Tests set their own values in vitest.config.ts and must never pick up the dev database from .env.
const envFile = path.join(API_ROOT, ".env");
if (!process.env.VITEST && existsSync(envFile)) process.loadEnvFile(envFile);

export const config = {
  mongodbUri: process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/sukipass",
  jwtSecret: process.env.JWT_SECRET ?? "sukipass-dev-secret",
  port: Number(process.env.PORT ?? 4000),
  uploadsDir: process.env.UPLOADS_DIR ?? path.join(API_ROOT, "uploads"),
};
