import { mkdirSync } from "node:fs";
import path from "node:path";
import { config } from "./config";

export const LOGOS_DIR = path.join(config.uploadsDir, "logos");

export function ensureUploadDirs() {
  mkdirSync(LOGOS_DIR, { recursive: true });
}
