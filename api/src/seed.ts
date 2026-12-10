import bcrypt from "bcryptjs";
import type { Model } from "mongoose";
import { cpSync, rmSync } from "node:fs";
import path from "node:path";
import { API_ROOT } from "./config";
import { Activity, Business, Card, Member } from "./models";
import { PRESETS } from "./presets";
import type { Program } from "./program";
import { slugify } from "./slug";
import { LOGOS_DIR, ensureUploadDirs } from "./uploads";

const SEED_IMAGES = path.join(API_ROOT, "seed", "images");
const PASSWORD = "suki1234";

/** Fixed ids, so a reseed keeps every id (and any token that names one) the same. */
export const SEED_IDS = {
  gupitKanto: "5eed00000000000000000b01",
  tintaInkStudio: "5eed00000000000000000b02",
  tsaaMo: "5eed00000000000000000b03",
} as const;

type SeedBusiness = { id: string; email: string; name: string; color: string; logo: string; program: Program };

const BUSINESSES: SeedBusiness[] = [
  {
    id: SEED_IDS.gupitKanto,
    email: "gupit@sukipass.demo",
    name: "Gupit Kanto",
    color: "#C8323C",
    logo: "gupit-kanto.svg",
    program: PRESETS.barbershop,
  },
  {
    id: SEED_IDS.tintaInkStudio,
    email: "tinta@sukipass.demo",
    name: "Tinta Ink Studio",
    color: "#232326",
    logo: "tinta-ink-studio.svg",
    program: PRESETS.tattooStudio,
  },
  {
    id: SEED_IDS.tsaaMo,
    email: "tsaa@sukipass.demo",
    name: "Tsaa Mo",
    color: "#A68BD8",
    logo: "tsaa-mo.svg",
    program: PRESETS.milkTea,
  },
];

/**
 * Wipes the 4 collections and the uploaded logos (Kapé Tayo's included), copies the seed logos back,
 * and creates the seeded Businesses with their owner logins. Running it twice gives the same result.
 */
export async function seed(): Promise<void> {
  // Drop the 4 collections, then rebuild their indexes, so nothing stale survives a reseed.
  for (const model of [Activity, Business, Card, Member] as Model<unknown>[]) {
    await model.collection.drop().catch(() => undefined); // already gone
    await model.createIndexes();
  }

  rmSync(LOGOS_DIR, { recursive: true, force: true });
  ensureUploadDirs();
  for (const b of BUSINESSES) cpSync(path.join(SEED_IMAGES, b.logo), path.join(LOGOS_DIR, b.logo));

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  await Business.insertMany(
    BUSINESSES.map((b) => ({
      _id: b.id,
      email: b.email,
      passwordHash,
      slug: slugify(b.name),
      name: b.name,
      logo: `/uploads/logos/${b.logo}`,
      color: b.color,
      program: b.program,
    })),
  );
}
