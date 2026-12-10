"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { Card } from "@/components/card";
import { BackIcon, GiftIcon } from "@/components/icons";
import { ApiError, api } from "@/lib/api";
import { INK, tint } from "@/lib/color";
import { formatNumber, initials, peso } from "@/lib/format";
import type { BusinessPage as Page } from "@/lib/types";

type State = { status: "loading" } | { status: "missing" } | { status: "error"; message: string } | { status: "ok"; page: Page };

// The Business page, as a Member sees it before joining: the faded preview Card with Add to Wallet
// over its bottom edge, then the Rewards tiles, then the Menu tiles. Layout follows the phone
// prototype's variant D.
export default function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    api<Page>(`/businesses/${encodeURIComponent(slug)}`)
      .then((page) => setState({ status: "ok", page }))
      .catch((err) =>
        setState(
          err instanceof ApiError && err.status === 404
            ? { status: "missing" }
            : { status: "error", message: err instanceof Error ? err.message : "Something went wrong" },
        ),
      );
  }, [slug]);

  if (state.status !== "ok") {
    return (
      <main className="grid min-h-dvh place-items-center p-8 text-center">
        {state.status === "loading" && <p className="font-bold text-muted">Loading…</p>}
        {state.status === "error" && <p className="font-bold text-muted">{state.message}</p>}
        {state.status === "missing" && (
          <div>
            <h1 className="font-display text-3xl font-bold">No shop at this address</h1>
            <p className="mt-2 font-bold text-muted">Check the web address under the shop&apos;s Join QR.</p>
          </div>
        )}
      </main>
    );
  }

  const { page } = state;
  const everyVisit = page.goals.filter((g) => g.everyVisit);

  return (
    <main className="mx-auto min-h-dvh max-w-[440px] pt-[max(env(safe-area-inset-top),16px)] pb-[140px]">
      <nav className="flex items-center justify-between px-5 font-display text-lg font-semibold">
        <Link href="/wallet" className="icon-btn" aria-label="Back to your Wallet">
          <BackIcon color={INK} />
        </Link>
        <span>Join</span>
        <span className="w-11" />
      </nav>

      <div className="relative px-5 pt-[22px]">
        <Card
          preview
          business={{ name: page.name, logo: page.logo, color: page.color, shopType: page.shopType }}
          goals={page.goals.map((g) => ({ id: g.id, name: g.name, count: 0, fill: g.fill }))}
          points={page.pointsOn ? 0 : null}
        />
        {/* Until the Member path ticket, Add to Wallet leads to the Wallet placeholder. */}
        <div className="absolute inset-x-10 -bottom-[26px]">
          <Link href="/wallet" className="btn btn-mango">
            Add to Wallet
          </Link>
        </div>
      </div>

      <h2 className="mx-5 mt-[50px] mb-3 font-display text-2xl font-bold">Rewards</h2>
      <div className="grid grid-cols-2 gap-3 px-5">
        {page.rewards.map((reward) => {
          const goal = page.goals.find((g) => g.id === reward.id);
          return (
            <div key={`${reward.kind}:${reward.id}`} className="sticker flex flex-col items-center gap-1 bg-surface px-2.5 py-3.5 text-center">
              <RewardRing />
              <b className="mt-1.5 font-display text-[17px] leading-[1.15] font-semibold">{reward.name}</b>
              <span className="text-sm font-bold text-muted">
                {reward.kind === "stamps" ? `${reward.cost} ${goal?.name ?? ""} Stamps` : `${formatNumber(reward.cost)} pts`}
              </span>
            </div>
          );
        })}
      </div>

      <h2 className="mx-5 mt-7 mb-3 font-display text-2xl font-bold">Menu</h2>
      <div className="px-5">
        <div className="grid grid-cols-2 gap-3">
          {page.items.map((item) => (
            <div key={item.id} className="sticker flex flex-col gap-1 rounded-[18px] bg-surface px-2.5 pt-2.5 pb-3">
              <div
                className="mb-1 grid h-[70px] place-items-center rounded-xl font-display text-[26px] font-bold"
                style={{ background: tint(page.color, 0.15), color: page.color }}
              >
                {initials(item.name)}
              </div>
              <b className="font-display text-lg leading-[1.15] font-semibold">{item.name}</b>
              <em className="font-display text-base font-semibold text-muted not-italic">{peso(item.price)}</em>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {item.earns.points !== null && <Chip>+{item.earns.points} pts</Chip>}
                {item.earns.goals.map((g) => (
                  <Chip key={g.id} stamp>
                    {g.name} Stamp
                  </Chip>
                ))}
              </div>
            </div>
          ))}
        </div>
        {everyVisit.length > 0 && (
          <p className="px-0.5 pt-3 text-sm font-semibold text-muted">
            Every Visit: +1 {everyVisit.map((g) => g.name).join(", ")} Stamp
          </p>
        )}
      </div>
    </main>
  );
}

function Chip({ children, stamp = false }: { children: React.ReactNode; stamp?: boolean }) {
  return (
    <span
      className={`rounded-full border-[1.5px] border-ink px-[9px] py-[3px] text-[13px] font-bold whitespace-nowrap ${
        stamp ? "bg-accent/30" : "bg-paper"
      }`}
    >
      {children}
    </span>
  );
}

/** The Reward's progress ring, empty before joining. The Member path ticket fills it in. */
function RewardRing() {
  return (
    <svg width="74" height="74" viewBox="0 0 72 72" aria-hidden>
      <circle cx="36" cy="36" r="30" className="fill-paper stroke-line" strokeWidth="7" />
      <g transform="translate(22 22)">
        <GiftIcon color={INK} size={28} />
      </g>
    </svg>
  );
}
