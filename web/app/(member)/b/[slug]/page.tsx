"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useState } from "react";
import { Card, LogoBadge, MemberCard } from "@/components/card";
import { BackIcon, GiftIcon, QrIcon } from "@/components/icons";
import { useLive } from "@/components/member-live";
import { MemberSignUpForm } from "@/components/member-sign-up";
import { ApiError, api } from "@/lib/api";
import { INK, textOn, tint } from "@/lib/color";
import { formatNumber, initials, peso } from "@/lib/format";
import { PILL_FIRST_MS, PILL_STEP_MS, earnedPills } from "@/lib/landing";
import { memberSession, type MemberSession } from "@/lib/member-session";
import { progress, toGo } from "@/lib/rewards";
import type { CardShape, BusinessPage as Page } from "@/lib/types";

type State = { status: "loading" } | { status: "missing" } | { status: "error"; message: string } | { status: "ok"; page: Page };

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong");

// The Business page, as a Member sees it. Before joining: the faded preview Card with Add to Wallet over
// its bottom edge. After: their live Card as the header, with a sticky Show Card QR button. Then the
// Rewards tiles and the Menu tiles. Layout follows the phone prototype's variant D. A Give or Redeem
// at the counter plays here, on the Card: see MemberLive.
export default function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [session, setSession] = useState<MemberSession | null>(null);
  const [signingUp, setSigningUp] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const live = useLive();

  // With a Member token, the page carries their Card here (or null until they add it).
  const fetchPage = useCallback(
    (token?: string) => api<Page>(`/businesses/${encodeURIComponent(slug)}`, { token }),
    [slug],
  );

  useEffect(() => {
    const signedIn = memberSession.get();
    setSession(signedIn);
    fetchPage(signedIn?.token)
      .then((page) => setState({ status: "ok", page }))
      .catch((err) =>
        setState(err instanceof ApiError && err.status === 404 ? { status: "missing" } : { status: "error", message: errorMessage(err) }),
      );
  }, [fetchPage]);

  // A landing on this Business's Card. Once it plays, its updated Card is the page's own.
  const pageId = state.status === "ok" ? state.page.id : null;
  const landing = pageId && live.landing?.card.business.id === pageId ? live.landing : null;
  useEffect(() => {
    if (landing && landing.phase !== "waiting") {
      setState((s) => (s.status === "ok" ? { ...s, page: { ...s.page, card: landing.card } } : s));
    }
  }, [landing]);

  // Tells MemberLive this page has its Card on screen, so a landing here can play.
  const { showing } = live;
  const hasCard = state.status === "ok" && !!session && !!state.page.card;
  useEffect(() => (pageId && hasCard ? showing(pageId) : undefined), [pageId, hasCard, showing]);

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

  /**
   * Adds the Card to the Member's Wallet and goes to the Wallet, which deals it in. A sign-in that no
   * longer checks out (a reseed wiped the Member) goes back to sign-up instead.
   */
  async function addToWallet(signedIn: MemberSession) {
    try {
      await api<CardShape>("/me/cards", { body: { businessId: page.id }, token: signedIn.token });
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) throw err;
      memberSession.clear();
      setSession(null);
      setSigningUp(true);
      return;
    }
    router.push(`/wallet?added=${encodeURIComponent(page.slug)}`);
  }

  async function tapAddToWallet() {
    if (!session) {
      setSigningUp(true);
      return;
    }
    setAdding(true);
    setAddError(null);
    try {
      await addToWallet(session);
    } catch (err) {
      setAddError(errorMessage(err));
      setAdding(false);
    }
  }

  // After sign-up the add carries on. A Member signing back in who already has this Card just sees it.
  async function continueAfterSignUp(signed: MemberSession) {
    setSession(signed);
    const fresh = await fetchPage(signed.token);
    if (fresh.card) {
      setState({ status: "ok", page: fresh });
      setSigningUp(false);
      return;
    }
    await addToWallet(signed);
  }

  if (signingUp) return <SignUpScreen page={page} onBack={() => setSigningUp(false)} onSignedIn={continueAfterSignUp} />;

  // Waiting for its turn, a landing shows the Card as it was; then it plays to the updated Card.
  const card = session ? (landing ? (landing.phase === "waiting" ? landing.before : landing.card) : (page.card ?? null)) : null;
  const everyVisit = page.goals.filter((g) => g.everyVisit);
  const tiles = card
    ? card.rewards.map((r) => ({
        key: `${r.kind}:${r.id}`,
        name: r.name,
        ready: r.ready,
        progress: progress(r),
        line: r.ready ? "Show at the counter" : toGo(r),
      }))
    : page.rewards.map((r) => ({
        key: `${r.kind}:${r.id}`,
        name: r.name,
        ready: false,
        progress: 0,
        line:
          r.kind === "stamps"
            ? `${r.cost} ${page.goals.find((g) => g.id === r.id)?.name ?? ""} Stamps`
            : `${formatNumber(r.cost)} pts`,
      }));

  return (
    <main className="mx-auto min-h-dvh max-w-[440px] pt-[max(env(safe-area-inset-top),16px)] pb-[140px]">
      <nav className="flex items-center justify-between px-5 font-display text-lg font-semibold">
        <Link href="/wallet" className="icon-btn" aria-label="Back to your Wallet">
          <BackIcon color={INK} />
        </Link>
        <span>{card ? "Card" : "Join"}</span>
        <span className="w-11" />
      </nav>

      <div className="relative px-5 pt-[22px]">
        {card ? (
          <MemberCard
            // Each landing plays on a fresh Card, so a second Give here slams and rolls again.
            key={landing?.activity.id}
            card={card}
            landing={landing?.phase === "playing" ? { kind: landing.activity.kind, before: landing.before } : undefined}
          />
        ) : (
          <>
            <Card
              preview
              business={{ name: page.name, logo: page.logo, color: page.color, shopType: page.shopType }}
              goals={page.goals.map((g) => ({ id: g.id, name: g.name, count: 0, fill: g.fill }))}
              points={page.pointsOn ? 0 : null}
            />
            <div className="absolute inset-x-10 -bottom-[26px]">
              <button type="button" className="btn btn-mango" onClick={tapAddToWallet} disabled={adding}>
                {adding ? "Adding…" : "Add to Wallet"}
              </button>
            </div>
          </>
        )}
      </div>
      {landing && landing.phase !== "waiting" && landing.activity.kind === "visit" && (
        // "Salamat, suki!" and the big pills drop in under the Card, before the Stamps slam down.
        <div key={landing.activity.id} className="flex flex-wrap justify-center gap-2.5 px-5 pt-[18px]" role="status">
          <p className="landing-thanks w-full text-center">Salamat, suki!</p>
          {earnedPills(landing).map((pill, i) => (
            <span key={pill} className="landing-pill" style={{ animationDelay: `${PILL_FIRST_MS + i * PILL_STEP_MS}ms` }}>
              {pill}
            </span>
          ))}
        </div>
      )}
      {addError && (
        <p role="alert" className="mx-5 mt-10 text-center font-bold text-error">
          {addError}
        </p>
      )}

      <h2 className={`mx-5 mb-3 font-display text-2xl font-bold ${card ? "mt-7" : "mt-[50px]"}`}>Rewards</h2>
      <div className="grid grid-cols-2 gap-3 px-5">
        {tiles.map((tile) => (
          <div
            key={tile.key}
            className={`sticker flex flex-col items-center gap-1 px-2.5 py-3.5 text-center ${tile.ready ? "bg-primary" : "bg-surface"}`}
          >
            <RewardRing progress={tile.progress} ready={tile.ready} />
            <b className="mt-1.5 font-display text-[17px] leading-[1.15] font-semibold">{tile.name}</b>
            <span className={`text-sm font-bold ${tile.ready ? "text-ink" : "text-muted"}`}>{tile.line}</span>
          </div>
        ))}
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

      {card && session && (
        <>
          {/* Sticky, so the Card QR is one tap away from anywhere on the page. */}
          <div
            className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[440px] px-[18px] pt-[22px] pb-[max(env(safe-area-inset-bottom),30px)]"
            style={{ background: "linear-gradient(rgba(255,246,229,0), var(--color-paper) 34%)" }}
          >
            <button type="button" className="btn btn-white" onClick={() => live.openQr(card.business)}>
              <QrIcon color={INK} /> Show Card QR
            </button>
          </div>
        </>
      )}
    </main>
  );
}

/** Member sign-up: name and mobile. Signs back in too. The add carries on once it's done. */
function SignUpScreen({
  page,
  onBack,
  onSignedIn,
}: {
  page: Page;
  onBack: () => void;
  onSignedIn: (session: MemberSession) => Promise<void>;
}) {
  const text = textOn(page.color);
  return (
    <main className="mx-auto min-h-dvh max-w-[440px] px-5 pt-[max(env(safe-area-inset-top),16px)] pb-10">
      <nav className="flex items-center justify-between font-display text-lg font-semibold">
        <button type="button" className="icon-btn" aria-label={`Back to ${page.name}`} onClick={onBack}>
          <BackIcon color={INK} />
        </button>
        <span>Join</span>
        <span className="w-11" />
      </nav>

      <div className="sticker mt-6 flex items-center gap-3 px-4 py-3" style={{ background: page.color, color: text }}>
        <LogoBadge name={page.name} logo={page.logo} color={page.color} text={text} size={44} />
        <div className="min-w-0">
          <b className="block font-display text-xl leading-tight font-bold">{page.name}</b>
          <span className="text-sm font-bold opacity-85">{page.shopType}</span>
        </div>
      </div>

      <h1 className="mt-7 font-display text-[30px] leading-[1.1] font-bold">Add {page.name} to your Wallet</h1>
      <p className="mt-2 font-bold text-muted">Just your name and mobile. Nothing to download.</p>

      <div className="sticker mt-6 bg-surface p-5">
        <MemberSignUpForm submitLabel="Add to Wallet" onSignedIn={onSignedIn} />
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

const RING_CIRCUMFERENCE = 2 * Math.PI * 30;

/** A Reward's progress ring around its gift. A ready Reward's tile is mango, so its ring fills white. */
function RewardRing({ progress, ready }: { progress: number; ready: boolean }) {
  return (
    <svg width="74" height="74" viewBox="0 0 72 72" aria-hidden>
      <circle cx="36" cy="36" r="30" className={`stroke-line ${ready ? "fill-surface" : "fill-paper"}`} strokeWidth="7" />
      {progress > 0 && (
        <circle
          cx="36"
          cy="36"
          r="30"
          fill="none"
          stroke={INK}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${RING_CIRCUMFERENCE * progress} ${RING_CIRCUMFERENCE}`}
          transform="rotate(-90 36 36)"
        />
      )}
      <g transform="translate(22 22)">
        <GiftIcon color={INK} size={28} />
      </g>
    </svg>
  );
}
