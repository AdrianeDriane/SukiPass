import type { Request, RequestHandler } from "express";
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

type Claims = { role: unknown; id: string | undefined };

/** The claims of the `Authorization: Bearer <token>` header: null with no token, "invalid" for a bad one. */
function readToken(req: Request): Claims | null | "invalid" {
  const header = req.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  try {
    const claims = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    return { role: claims.role, id: claims.sub };
  } catch {
    return "invalid";
  }
}

/** Requires an `Authorization: Bearer <token>` header carrying the given role. */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    const claims = readToken(req);
    if (!claims) throw new HttpError(401, "Sign in first");
    if (claims === "invalid") throw new HttpError(401, "Your sign-in has expired. Sign in again.");
    if (claims.role !== role || !claims.id) throw new HttpError(403, "Not allowed");
    req.auth = { role, id: claims.id };
    next();
  };
}

/**
 * For a public route that shows more to someone signed in with the given role: sets `req.auth` for a
 * valid token of that role, and serves the public view for no token, a bad one, or another role's.
 */
export function optionalRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    const claims = readToken(req);
    if (claims && claims !== "invalid" && claims.role === role && claims.id) req.auth = { role, id: claims.id };
    next();
  };
}
