import { Router } from "express";
import { activityShape } from "../activity-shape";
import { requireRole } from "../auth";
import { HttpError } from "../http-error";
import { Activity, Business, Card } from "../models";

export const dashboardRoutes = Router();

/** Local midnight `days` days before `now`'s date. */
const startOfDay = (now: Date, days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);

const sum = (ns: number[]) => ns.reduce((total, n) => total + n, 0);

/** A local date as YYYY-MM-DD. */
const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const CHART_DAYS = 28;
const WEEK_DAYS = 7;
const FEED_SIZE = 10;

// The owner's dashboard: 4 tiles, a chart of Visits per day for the 28 days ending today, and the 10
// newest activities. Days are the laptop's local days. "The last 7 days" rolls: today and the 6 days
// before it, never Monday to Sunday, so a Monday-morning demo still shows a week, and the tiles add up
// to the chart's last 7 bars.
dashboardRoutes.get("/business/dashboard", requireRole("owner"), async (req, res) => {
  const business = await Business.findById(req.auth!.id);
  if (!business) throw new HttpError(401, "Sign in first");

  const now = new Date();
  const [members, chartActivities, feed] = await Promise.all([
    // Joining isn't logged: the Members tile counts the Cards here.
    Card.countDocuments({ business: business._id }),
    Activity.find({ business: business._id, at: { $gte: startOfDay(now, CHART_DAYS - 1) } }),
    Activity.find({ business: business._id }).sort({ at: -1, _id: -1 }).limit(FEED_SIZE),
  ]);

  const visitsPerDay = new Map<string, number>();
  for (let days = CHART_DAYS - 1; days >= 0; days--) visitsPerDay.set(dateKey(startOfDay(now, days)), 0);
  for (const a of chartActivities) {
    const key = dateKey(a.at);
    if (a.kind === "visit" && visitsPerDay.has(key)) visitsPerDay.set(key, visitsPerDay.get(key)! + 1);
  }

  const lastWeek = chartActivities.filter((a) => a.at >= startOfDay(now, WEEK_DAYS - 1));
  const visits = lastWeek.filter((a) => a.kind === "visit");
  const redeems = lastWeek.filter((a) => a.kind === "redeem");

  res.json({
    tiles: {
      members,
      visits: visits.length,
      stampsGiven: sum(visits.flatMap((v) => [...(v.stampsAdded?.values() ?? [])])),
      pointsGiven: sum(visits.map((v) => v.pointsAdded ?? 0)),
      rewardsRedeemed: sum(redeems.flatMap((r) => (r.rewards ?? []).map((reward) => reward.qty))),
    },
    visitsPerDay: [...visitsPerDay].map(([date, visits]) => ({ date, visits })),
    feed: feed.map(activityShape),
  });
});
