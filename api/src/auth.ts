import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { config } from "./config";
import { HttpError } from "./http-error";

export type Role = "owner" | "member";

// Owner and Member tokens share one secret; the role claim tells them apart.
const EXPIRY: Record<Role, string> = { owner: "7d", member: "365d" };

export function signToken(role: Role, id: string): string {
  return jwt.sign({ role }, config.jwtSecret, { subject: id, expiresIn: EXPIRY[role] as "7d" });
}

declare module "express-serve-static-core" {
  interface Request {
    auth?: { role: Role; id: string };
  }
}

/** Requires an `Authorization: Bearer <token>` header carrying the given role. */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    const header = req.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw new HttpError(401, "Sign in first");
    let claims: jwt.JwtPayload;
    try {
      claims = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    } catch {
      throw new HttpError(401, "Your sign-in has expired. Sign in again.");
    }
    if (claims.role !== role || !claims.sub) throw new HttpError(403, "Not allowed");
    req.auth = { role, id: claims.sub };
    next();
  };
}
