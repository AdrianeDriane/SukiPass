"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CARD_QR_CLOSE_MS, CardQr } from "./card-qr";
import { REDEEMED_HOLD_MS, RewardTakeover, TAKEOVER_OUT_MS } from "./reward-takeover";
import { ApiError, api } from "@/lib/api";
import { landingMotion, madeReady, redeemedNames } from "@/lib/landing";
import { memberSession } from "@/lib/member-session";
import type { ActivityEntry, CardShape, Wallet } from "@/lib/types";

// Live updates on the phone. While any Member screen is open, this polls GET /me/activities every
// second, starting from the latest activity id GET /me/wallet gives. Each new Give or Redeem then
// plays on its Business page, whatever screen was open: the Card QR flips back by itself, the page
// opens, and the Card plays the landing. A Give that readies a Reward ends in the Reward ready
// takeover, which stays until a Redeem lands (slamming REDEEMED over it at its Business), or a tap.

const POLL_MS = 1000;
/** A poll that hangs this long (the iPhone slept mid-request) is dropped, so the next one can run. */
const POLL_TIMEOUT_MS = 8000;
/** How long a landing waits for its Business page to load before it gives up on the Card. */
const PAGE_WAIT_MS = 10000;
/** The toast's own animation runs 2.8 s. */
const TOAST_MS = 2900;
/**
 * The landing starts this long into the Card QR's flip back, as in the prototype, while the dimmed
 * backdrop finishes fading over it.
 */
const LANDING_AFTER_QR_MS = 450;

type Business = CardShape["business"];

/** A landing on one Business's Card: waiting for its Business page to show the Card, playing, or played. */
export type Landing = ActivityEntry & { phase: "waiting" | "playing" | "done" };

/** What the Member screens share with MemberLive. */
type Live = {
  /** The landing on the Business page now, if any. */
  landing: Landing | null;
  openQr: (business: Business) => void;
  /** The Business page has this Business's Card on screen. Returns what to call when it goes. */
  showing: (businessId: string) => () => void;
};

const LiveContext = createContext<Live>({ landing: null, openQr: () => {}, showing: () => () => {} });

/** The live landing, and the Card QR, for the Member screens under MemberLive. */
export const useLive = () => useContext(LiveContext);

/** Resolves after `ms`, for the landing player's timeline. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * An overlay that both the landing player and a tap can close. The player reads `ref` between its
 * awaits. `close` plays the exit once, however many ask, and resolves when the overlay is gone. An
 * overlay opened again meanwhile stays.
 */
function useOverlay<T extends object>(exitMs: number) {
  type Shown = T & { closing: boolean };
  const [state, setState] = useState<Shown | null>(null);
  const ref = useRef<Shown | null>(null);
  const closing = useRef<Promise<void> | null>(null);

  const set = useCallback((next: Shown | null) => {
    ref.current = next;
    setState(next);
  }, []);
  const open = useCallback((value: T) => set({ ...value, closing: false }), [set]);
  const update = useCallback((patch: Partial<T>) => ref.current && set({ ...ref.current, ...patch }), [set]);
  const close = useCallback(() => {
    const shown = ref.current;
    if (!shown) return Promise.resolve();
    closing.current ??= (async () => {
      const leaving = { ...shown, closing: true };
      set(leaving);
      await wait(exitMs);
      if (ref.current === leaving) set(null);
      closing.current = null;
    })();
    return closing.current;
  }, [exitMs, set]);

  return { state, ref, open, update, close };
}

export function MemberLive({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [landing, setLanding] = useState<Landing | null>(null);
  const [toast, setToast] = useState<{ key: string; text: string } | null>(null);
  const qr = useOverlay<{ business: Business; code: string }>(CARD_QR_CLOSE_MS);
  const takeover = useOverlay<{ business: Business; reward: string; redeemed: boolean }>(TAKEOVER_OUT_MS);
  const { ref: qrRef, open: showQr, close: closeQr } = qr;
  const { ref: takeoverRef, open: showTakeover, update: updateTakeover, close: closeTakeover } = takeover;

  const openQr = useCallback(
    (business: Business) => {
      const session = memberSession.get();
      if (session) showQr({ business, code: session.code });
    },
    [showQr],
  );

  // Which Business page has its Card on screen, and the landing waiting for it to.
  const shown = useRef<string | null>(null);
  const onShown = useRef<(() => void) | null>(null);

  const showing = useCallback((businessId: string) => {
    shown.current = businessId;
    onShown.current?.();
    return () => {
      if (shown.current === businessId) shown.current = null;
      // A played landing leaves with its page, so coming back to the page doesn't play it again.
      setLanding((l) => (l?.card.business.id === businessId && l.phase === "done" ? null : l));
    };
  }, []);

  /** Resolves true once the Business page shows this Business's Card, or false if it never does. */
  const pageShows = useCallback(
    (businessId: string) =>
      new Promise<boolean>((resolve) => {
        const giveUp = setTimeout(() => {
          onShown.current = null;
          resolve(false);
        }, PAGE_WAIT_MS);
        onShown.current = () => {
          if (shown.current !== businessId) return;
          clearTimeout(giveUp);
          onShown.current = null;
          resolve(true);
        };
        onShown.current();
      }),
    [],
  );

  /** Plays one landing, start to finish. */
  const play = useCallback(
    async (entry: ActivityEntry) => {
      const { business } = entry.card;
      const kind = entry.activity.kind;

      // Reward ready stays up through a Give, which plays beneath it. A Redeem wipes it away, slamming
      // REDEEMED over it first when the Redeem is at its Business.
      if (kind === "redeem") {
        const readyShown = takeoverRef.current;
        if (readyShown && !readyShown.closing && readyShown.business.id === business.id) {
          updateTakeover({ redeemed: true });
          await wait(REDEEMED_HOLD_MS);
        }
        await closeTakeover();
      }
      // The Card QR flips back by itself.
      if (qrRef.current) {
        void closeQr();
        await wait(LANDING_AFTER_QR_MS);
      }

      // The landing plays on the Business page, where the Card is the header.
      setLanding({ ...entry, phase: "waiting" });
      if (shown.current !== business.id) router.push(`/b/${encodeURIComponent(business.slug)}`);
      if (await pageShows(business.id)) {
        window.scrollTo(0, 0);
        setLanding({ ...entry, phase: "playing" });
        if (kind === "redeem") setToast({ key: entry.activity.id, text: `Redeemed · ${redeemedNames(entry)}` });
        await wait(landingMotion(kind, entry.before.goals, entry.card.goals).duration);
      }
      // Played, it stays on its page (the pills under the Card) until that page goes.
      setLanding((l) =>
        l?.activity.id === entry.activity.id ? (shown.current === business.id ? { ...l, phase: "done" } : null) : l,
      );

      const ready = madeReady(entry);
      if (ready) showTakeover({ business, reward: ready.name, redeemed: false });
    },
    [router, pageShows, takeoverRef, updateTakeover, closeTakeover, qrRef, closeQr, showTakeover],
  );

  // Landings play one at a time, in the order they happened.
  const queue = useRef<ActivityEntry[]>([]);
  const playing = useRef(false);
  const drain = useCallback(async () => {
    if (playing.current) return;
    playing.current = true;
    try {
      for (let entry = queue.current.shift(); entry; entry = queue.current.shift()) await play(entry);
    } finally {
      playing.current = false;
    }
  }, [play]);
  // The poll below runs once for the whole app, so it reaches the player through a ref.
  const drainRef = useRef(drain);
  useEffect(() => {
    drainRef.current = drain;
  }, [drain]);

  useEffect(() => {
    let token: string | null = null;
    /** The newest activity already queued; undefined until the Wallet says where to start. */
    let after: string | null | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let inFlight: AbortController | null = null;
    let stopped = false;

    async function poll(signal: AbortSignal) {
      // Follows whoever is signed in: a sign-up on the Business page starts the poll.
      const session = memberSession.get();
      if ((session?.token ?? null) !== token) {
        token = session?.token ?? null;
        after = undefined;
      }
      if (!token) return;
      if (after === undefined) {
        after = (await api<Wallet>("/me/wallet", { token, signal })).latestActivityId;
        return;
      }
      const query = after ? `?after=${encodeURIComponent(after)}` : "";
      let entries: ActivityEntry[];
      try {
        entries = await api<ActivityEntry[]>(`/me/activities${query}`, { token, signal });
      } catch (err) {
        // A reseed wiped the activity this poll was following: start again from the Wallet's latest,
        // straight away, so a Give just after the reseed isn't taken for history.
        if (!(err instanceof ApiError && err.status === 410)) throw err;
        after = (await api<Wallet>("/me/wallet", { token, signal })).latestActivityId;
        return;
      }
      // A wake can overlap two polls: queue only what's newer than what's already queued. Ids sort by
      // creation time, as hex strings too.
      const fresh = entries.filter((e) => !after || e.activity.id > after);
      if (!fresh.length) return;
      after = fresh[fresh.length - 1]!.activity.id;
      queue.current.push(...fresh);
      void drainRef.current();
    }

    async function tick() {
      if (stopped) return;
      clearTimeout(timer);
      // After a wake, don't wait on a request the sleep left hanging.
      inFlight?.abort();
      const request = new AbortController();
      inFlight = request;
      const giveUp = setTimeout(() => request.abort(), POLL_TIMEOUT_MS);
      try {
        await poll(request.signal);
      } catch {
        // Offline, asleep or signed out: the next tick tries again.
      } finally {
        clearTimeout(giveUp);
        if (inFlight === request && !stopped) {
          inFlight = null;
          timer = setTimeout(tick, POLL_MS);
        }
      }
    }

    // Safari pauses the page while the iPhone sleeps: poll straight away when it wakes.
    const wake = () => {
      if (document.visibilityState === "visible") void tick();
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("pageshow", wake);
    window.addEventListener("online", wake);
    void tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
      inFlight?.abort();
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("pageshow", wake);
      window.removeEventListener("online", wake);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const hide = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(hide);
  }, [toast]);

  const value = useMemo(() => ({ landing, openQr, showing }), [landing, openQr, showing]);

  return (
    <LiveContext.Provider value={value}>
      {children}
      {qr.state && <CardQr business={qr.state.business} code={qr.state.code} closing={qr.state.closing} onTap={closeQr} />}
      {takeover.state && (
        <RewardTakeover
          // A Give that readies another Reward under it brings its own takeover in.
          key={`${takeover.state.business.id}:${takeover.state.reward}`}
          business={takeover.state.business}
          reward={takeover.state.reward}
          redeemed={takeover.state.redeemed}
          leaving={takeover.state.closing}
          onTap={closeTakeover}
        />
      )}
      {toast && (
        <div key={toast.key} className="toast" role="status">
          {toast.text}
        </div>
      )}
    </LiveContext.Provider>
  );
}
