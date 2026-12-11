import bcrypt from "bcryptjs";
import type { Model } from "mongoose";
import { cpSync, rmSync } from "node:fs";
import path from "node:path";
import { API_ROOT } from "./config";
import { give, redeem } from "./give-redeem";
import { Activity, Business, Card, Member } from "./models";
import { PRESETS } from "./presets";
import type { Program } from "./program";
import { SEED_IDS, seedMembers } from "./seed-history";
import { slugify } from "./slug";
import { LOGOS_DIR, ensureUploadDirs } from "./uploads";

const SEED_IMAGES = path.join(API_ROOT, "seed", "images");
const PASSWORD = "suki1234";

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
 * creates the seeded Businesses with their owner logins and the seeded Members with their Cards, and
 * replays their history. Ids are fixed, so a reseed keeps every id (and any token that names one) the
 * same; the history's dates count back from now.
 */
export async function seed(): Promise<void> {
  // Drop the 4 collections, then rebuild their indexes, so nothing stale survives a reseed. Members go
  // first and come back last: until the seed is done, a phone signed in as a seeded Member gets 401 and
  // polls again, rather than reading a Wallet whose Business is gone or whose history is half replayed,
  // and taking the rest of the history for new Visits.
  for (const model of [Member, Activity, Business, Card] as Model<unknown>[]) {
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

  const members = seedMembers(new Date());
  const cards = members.flatMap((m) => m.cards.map((card) => ({ ...card, member: m.id })));
  await Card.insertMany(
    cards.map((c) => ({ _id: c.id, member: c.member, business: c.business, addedAt: c.addedAt })),
  );

  // Replay the history through the counter's own Give and Redeem, so every balance matches the log.
  // Each Member's activities go in order, so their ids sort by time; Members go side by side. Give and
  // Redeem only read a Member's id and name, so the Members are saved after.
  const memberDocs = members.map(
    (m) => new Member({ _id: m.id, name: m.name, mobile: m.mobile, code: m.code, joinedAt: m.joinedAt }),
  );
  const byId = <T extends { id: string }>(docs: T[]) => new Map(docs.map((d) => [d.id, d]));
  const memberById = byId(memberDocs);
  const [businessById, cardById] = await Promise.all([Business.find().then(byId), Card.find().then(byId)]);
  await Promise.all(
    members.map(async (m) => {
      const history = m.cards
        .flatMap((card) => card.history.map((event) => ({ ...event, card })))
        .sort((a, b) => a.at.getTime() - b.at.getTime());
      for (const event of history) {
        const scanned = {
          business: businessById.get(event.card.business)!,
          member: memberById.get(m.id)!,
          card: cardById.get(event.card.id)!,
        };
        if ("give" in event) await give(scanned, event.give, event.at);
        else await redeem(scanned, event.redeem, event.at);
      }
    }),
  );
  await Member.insertMany(memberDocs);
}
