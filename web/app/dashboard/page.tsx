"use client";

import { useEffect, useState } from "react";
import { OwnerLoading, OwnerShell } from "@/components/owner-shell";
import { VisitsChart } from "@/components/visits-chart";
import { countedNames, visitEarned } from "@/lib/activity-words";
import { api } from "@/lib/api";
import { formatNumber, timeAgo } from "@/lib/format";
import { earnedLine } from "@/lib/give-preview";
import { ownerSession } from "@/lib/owner-session";
import type { Activity, Dashboard as DashboardData, Program } from "@/lib/types";
import { useOwnerBusiness } from "@/lib/use-owner-business";

// The owner's dashboard, on the laptop: 4 tiles for the last 7 days, Visits per day for 28 days, and
// the 10 newest Visits and Redeems. It loads fresh each time it opens, so after a Give and a Redeem in
// Counter mode the tiles and the feed have moved. Labels say Members, never suki.
export default function Dashboard() {
  const { business, error } = useOwnerBusiness("onboarded");
  const [data, setData] = useState<DashboardData | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!business) return;
    api<DashboardData>("/business/dashboard", { token: ownerSession.get() })
      .then(setData)
      .catch((err) => setProblem(err instanceof Error ? err.message : "Something went wrong"));
  }, [business]);

  if (!business?.program || !data) return <OwnerLoading error={error ?? problem} />;
  const { program } = business;
  const { tiles } = data;
  // Only the balances this Program has: Tinta Ink Studio gives no Stamps, and Tsaa Mo no Points.
  const given = [
    ...(program.stampGoals.length ? [{ value: tiles.stampsGiven, unit: "Stamps" }] : []),
    ...(program.pointsOn ? [{ value: tiles.pointsGiven, unit: "pts" }] : []),
  ];

  return (
    <OwnerShell who={business.name} current="/dashboard" wide>
      <h1 className="font-display text-4xl font-bold">Dashboard</h1>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        <Tile label="Members" note="with a Card here" figures={[{ value: tiles.members }]} />
        <Tile label="Visits" note="last 7 days" figures={[{ value: tiles.visits }]} />
        <Tile label="Stamps and Points given" note="last 7 days" figures={given} wide />
        <Tile label="Rewards redeemed" note="last 7 days" figures={[{ value: tiles.rewardsRedeemed }]} />
      </div>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section className="sticker bg-surface p-6">
          <h2 className="font-display text-2xl font-bold">Visits per day</h2>
          <p className="mb-8 font-bold text-muted">The last 4 weeks</p>
          <VisitsChart days={data.visitsPerDay} />
        </section>
        <section className="sticker bg-surface p-6">
          <h2 className="mb-2 font-display text-2xl font-bold">Latest at the counter</h2>
          {data.feed.length ? (
            <ol className="divide-y-2 divide-line">
              {data.feed.map((a) => (
                <FeedRow key={a.id} activity={a} program={program} />
              ))}
            </ol>
          ) : (
            <p className="py-4 font-bold text-muted">No Visits yet. Each Give and Redeem in Counter mode shows up here.</p>
          )}
        </section>
      </div>
    </OwnerShell>
  );
}

/** A tile's numbers, each with its unit in smaller type: "40 Stamps 685 pts". */
type Figure = { value: number; unit?: string };

/** `wide` gives a tile with two numbers two columns of the row. */
function Tile({ label, note, figures, wide = false }: { label: string; note: string; figures: Figure[]; wide?: boolean }) {
  return (
    <section className={`sticker bg-surface px-5 py-4 ${wide ? "lg:col-span-2" : ""}`}>
      <h2 className="font-display text-lg font-semibold">{label}</h2>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-4 font-display text-5xl leading-tight font-bold">
        {figures.map((f) => (
          <span key={f.unit ?? "value"}>
            {formatNumber(f.value)}
            {f.unit && <span className="ml-1.5 text-2xl">{f.unit}</span>}
          </span>
        ))}
      </p>
      <p className="text-sm font-bold text-muted">{note}</p>
    </section>
  );
}

/** A Visit's Items and what it earned, or a Redeem's Rewards, in the Program's own names. */
function whatHappened(activity: Activity, program: Program) {
  const goalName = (id: string) => program.stampGoals.find((g) => g.id === id)?.name ?? id;
  if (activity.kind === "visit") {
    const items = countedNames(activity.items, (id) => program.items.find((i) => i.id === id)?.name ?? id);
    const earned = earnedLine(visitEarned(activity, goalName));
    return items ? `${items} · ${earned}` : earned;
  }
  // A Stamp goal's Reward has the goal's id.
  const rewardName = (id: string) =>
    program.stampGoals.find((g) => g.id === id)?.reward ?? program.pointsRewards.find((r) => r.id === id)?.name ?? id;
  return countedNames(activity.rewards, rewardName);
}

function FeedRow({ activity, program }: { activity: Activity; program: Program }) {
  const visit = activity.kind === "visit";
  return (
    <li className="flex items-start gap-3 py-3">
      <span
        className={`mt-0.5 w-[72px] shrink-0 rounded-full border-2 border-ink py-0.5 text-center text-sm font-bold ${
          visit ? "bg-paper" : "bg-accent"
        }`}
      >
        {visit ? "Visit" : "Redeem"}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <b className="truncate font-display text-lg font-semibold">{activity.memberName}</b>
          <time dateTime={activity.at} className="ml-auto shrink-0 text-sm font-bold text-muted">
            {timeAgo(activity.at)}
          </time>
        </div>
        <p className="font-semibold text-muted">{whatHappened(activity, program)}</p>
      </div>
    </li>
  );
}
