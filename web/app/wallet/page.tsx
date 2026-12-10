"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type UIEvent } from "react";
import { LogoBadge, MemberCard } from "@/components/card";
import { Mark } from "@/components/logo";
import { MemberSignUpForm } from "@/components/member-sign-up";
import { ApiError, api } from "@/lib/api";
import { INK, textOn } from "@/lib/color";
import { memberSession, type MemberSession } from "@/lib/member-session";
import { readyNames } from "@/lib/rewards";
import type { Wallet } from "@/lib/types";

type State =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "error"; message: string }
  | { status: "ok"; wallet: Wallet };

/** The gap between Cards on the rail, in px (Tailwind's gap-3.5). */
const RAIL_GAP = 14;
/** The prototype deals the Card in, then says so 800 ms later. The toast's own animation runs 2.8 s. */
const TOAST_AFTER_MS = 800;
const TOAST_FOR_MS = 2900;

// The Wallet: a swipe rail of big Cards, one at a time and newest first, page dots under it, and a
// Ready to claim list. Add to Wallet lands here with ?added=<slug>, which deals that Card in from the
// right and shows a toast. It stays in Safari, signed in from localStorage.
export default function WalletPage() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [added, setAdded] = useState<string | null>(null);
  const [toast, setToast] = useState(false);
  const [active, setActive] = useState(0);

  const load = useCallback(async (session: MemberSession) => {
    try {
      const wallet = await api<Wallet>("/me/wallet", { token: session.token });
      memberSession.set({ token: session.token, name: wallet.name, code: wallet.code });
      setState({ status: "ok", wallet });
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        // A reseed wiped this Member, or the sign-in is too old: sign in again.
        memberSession.clear();
        setState({ status: "signed-out" });
      } else {
        setState({ status: "error", message: err instanceof Error ? err.message : "Something went wrong" });
      }
    }
  }, []);

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("added");
    if (slug) {
      setAdded(slug);
      // Tidy the address, so a reload doesn't deal the Card in again.
      window.history.replaceState(null, "", "/wallet");
    }
    const session = memberSession.get();
    if (session) load(session);
    else setState({ status: "signed-out" });
  }, [load]);

  const loaded = state.status === "ok";
  useEffect(() => {
    if (!added || !loaded) return;
    const show = setTimeout(() => setToast(true), TOAST_AFTER_MS);
    const hide = setTimeout(() => setToast(false), TOAST_AFTER_MS + TOAST_FOR_MS);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [added, loaded]);

  function onRailScroll(e: UIEvent<HTMLDivElement>) {
    const rail = e.currentTarget;
    const slot = rail.firstElementChild as HTMLElement | null;
    if (slot) setActive(Math.round(rail.scrollLeft / (slot.offsetWidth + RAIL_GAP)));
  }

  if (state.status === "loading" || state.status === "error") {
    return (
      <main className="grid min-h-dvh place-items-center p-8 text-center">
        <p className="font-bold text-muted">{state.status === "error" ? state.message : "Loading…"}</p>
      </main>
    );
  }

  if (state.status === "signed-out") {
    return (
      <main className="mx-auto min-h-dvh max-w-[440px] px-5 pt-[max(env(safe-area-inset-top),20px)] pb-10">
        <TopBar />
        <h1 className="mt-8 font-display text-[34px] leading-tight font-bold">Open your Wallet</h1>
        <p className="mt-2 font-bold text-muted">Your Cards from every shop, in one place.</p>
        <div className="sticker mt-6 bg-surface p-5">
          <MemberSignUpForm submitLabel="Open my Wallet" onSignedIn={load} />
        </div>
        <ScanHint />
      </main>
    );
  }

  const { wallet } = state;
  const ready = wallet.cards.filter((card) => card.rewards.some((r) => r.ready));
  const count = wallet.cards.length;

  return (
    <main className="mx-auto min-h-dvh max-w-[440px] pt-[max(env(safe-area-inset-top),20px)] pb-[60px]">
      <TopBar className="px-5" initial={wallet.name.trim()[0]?.toUpperCase()} />
      <div className="mt-5 flex items-baseline justify-between gap-3 px-5">
        <h1 className="min-w-0 truncate font-display text-[34px] font-bold">{wallet.name.split(/\s+/)[0]}&apos;s Wallet</h1>
        <span className="shrink-0 font-bold text-muted">
          {count} Card{count === 1 ? "" : "s"}
        </span>
      </div>

      {count === 0 ? (
        <div className="mx-5 mt-5 rounded-card border-[2.5px] border-dashed border-ink px-5 py-10 text-center">
          <p className="font-display text-2xl font-bold">No Cards yet</p>
          <ScanHint />
        </div>
      ) : (
        <>
          <div
            className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pt-5 pb-3.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            onScroll={onRailScroll}
          >
            {wallet.cards.map((card, i) => (
              <Link
                key={card.business.id}
                href={`/b/${card.business.slug}`}
                className="block shrink-0 basis-[calc(100%-28px)] snap-center"
                aria-label={`${card.business.name} Card`}
              >
                <MemberCard card={card} className={`h-full ${i === 0 && card.business.slug === added ? "deal" : ""}`} />
              </Link>
            ))}
          </div>

          <div className="flex justify-center gap-2" aria-hidden>
            {wallet.cards.map((card, i) => (
              <i
                key={card.business.id}
                className="pager-dot"
                data-on={i === active || undefined}
                data-ready={card.rewards.some((r) => r.ready) || undefined}
              />
            ))}
          </div>

          {ready.length > 0 && (
            <>
              <h2 className="mx-5 mt-7 mb-3 font-display text-2xl font-bold">Ready to claim</h2>
              {ready.map((card) => (
                <Link
                  key={card.business.id}
                  href={`/b/${card.business.slug}`}
                  className="mx-5 mb-2.5 flex items-center gap-3 rounded-[18px] border-[2.5px] border-ink bg-surface px-3.5 py-3 shadow-[0_3px_0_var(--color-ink)]"
                >
                  <LogoBadge
                    name={card.business.name}
                    logo={card.business.logo}
                    color={card.business.color}
                    text={textOn(card.business.color)}
                    outline={INK}
                    size={40}
                  />
                  <div className="min-w-0">
                    <b className="block font-display text-lg leading-tight font-semibold">{readyNames(card).join(", ")}</b>
                    <span className="text-sm font-bold text-muted">{card.business.name}</span>
                  </div>
                  <span className="ml-auto font-display text-[22px] font-bold" aria-hidden>
                    ›
                  </span>
                </Link>
              ))}
            </>
          )}
        </>
      )}

      {toast && (
        <div className="toast" role="status">
          Added to your Wallet ✓
        </div>
      )}
    </main>
  );
}

function TopBar({ initial, className = "" }: { initial?: string; className?: string }) {
  return (
    <header className={`flex items-center gap-2 ${className}`}>
      <Mark size={32} />
      <span className="font-display text-[21px] font-bold">SukiPass</span>
      {initial && (
        <span className="ml-auto grid size-10 place-items-center rounded-full border-[2.5px] border-ink bg-accent font-display text-[17px] font-bold">
          {initial}
        </span>
      )}
    </header>
  );
}

function ScanHint() {
  return (
    <p className="mt-6 text-center text-sm font-semibold text-muted">
      To add a Card, scan a shop&apos;s Join QR with your phone&apos;s camera.
    </p>
  );
}
