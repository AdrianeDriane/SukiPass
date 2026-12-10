import type { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import multer from "multer";
import { config } from "./config";
import { HttpError } from "./http-error";

// Logos live on the API's local disk and are served at /uploads. MongoDB stores only the relative path.
export const LOGOS_DIR = path.join(config.uploadsDir, "logos");

export function ensureUploadDirs() {
  mkdirSync(LOGOS_DIR, { recursive: true });
}

/** Each accepted image type, and the extension its file is saved with. */
const LOGO_TYPES: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};
const MAX_LOGO_MB = 2;

const logoUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureUploadDirs();
      cb(null, LOGOS_DIR);
    },
    // A random name, so a logo's path never clashes or reveals what it was called.
    filename: (_req, file, cb) => cb(null, `${randomBytes(9).toString("base64url")}${LOGO_TYPES[file.mimetype]}`),
  }),
  limits: { fileSize: MAX_LOGO_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, Object.hasOwn(LOGO_TYPES, file.mimetype)),
}).single("logo");

const LOGO_PATH = /^\/uploads\/logos\/([\w-]+\.(?:png|jpg|webp|gif|svg))$/;

/** Whether a relative path names a logo that was uploaded here. */
export function isUploadedLogo(logoPath: string): boolean {
  const file = LOGO_PATH.exec(logoPath)?.[1];
  return file !== undefined && existsSync(path.join(LOGOS_DIR, file));
}

/** Saves the request's `logo` file and returns its relative path, such as /uploads/logos/abc.png. */
export async function receiveLogo(req: Request, res: Response): Promise<string> {
  await new Promise<void>((resolve, reject) => {
    logoUpload(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        reject(
          new HttpError(
            400,
            err.code === "LIMIT_FILE_SIZE" ? `Logos can be up to ${MAX_LOGO_MB} MB` : "Upload one image as your logo",
          ),
        );
      } else if (err) reject(err);
      else resolve();
    });
  });
  if (!req.file) throw new HttpError(400, "Upload a PNG, JPG, WebP, GIF or SVG image");
  return `/uploads/logos/${req.file.filename}`;
}
