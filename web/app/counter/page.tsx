"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { MemberCard } from "@/components/card";
import { CardQrScanner } from "@/components/card-qr-scanner";
import { OwnerLoading, OwnerShell } from "@/components/owner-shell";
import { api } from "@/lib/api";
import { formatMemberCode, formatNumber } from "@/lib/format";
import { earnedLine, givePreview, givesStampOnly, itemEarns, type Earned, type Taps } from "@/lib/give-preview";
import { ownerSession } from "@/lib/owner-session";
import { nearestRewardLine } from "@/lib/rewards";
import type { Activity, CardReward, CardShape, CounterMember, CounterResult, Program } from "@/lib/types";
import { useOwnerBusiness } from "@/lib/use-owner-business";

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong");

/** The Items or Rewards tapped, without any count that dropped to 0. */
const withCount = (counts: Taps, id: string, change: number): Taps => {
  const { [id]: current = 0, ...rest } = counts;
  const next = current + change;
  return next > 0 ? { ...rest, [id]: next } : rest;
};

const toCounts = (counts: Taps) => Object.entries(counts).map(([id, qty]) => ({ id, qty }));

// Counter mode, on the laptop. The webcam reads the Member's Card QR, or Staff type its 6 digits.
// Then, on one screen: the Member's Card, Give for a Visit, and Redeem. Give and Redeem save apart, so
// a Member can buy a coffee and Redeem a free one in the same trip to the counter. The owner token is
// per tab, so two Businesses can run Counter mode side by side.
export default function Counter() {
  const { business, error } = useOwnerBusiness("onboarded");
  const [member, setMember] = useState<CounterMember | null>(null);
  const [toast, setToast] = useState<{ key: number; text: string } | null>(null);
  if (!business?.program) return <OwnerLoading error={error} />;

  const saved = (result: CounterResult) => {
    setMember((m) => m && { ...m, card: result.card });
    setToast({ key: Date.now(), text: activityLine(result.activity, result.card) });
  };

  return (
    <OwnerShell who={business.name} wide>
      {member ? (
        <div className="grid items-start gap-8 lg:grid-cols-[340px_1fr] xl:grid-cols-[340px_1fr_1fr]">
          <div className="lg:row-span-2 xl:row-span-1">
            <p className="text-sm font-bold tracking-wide text-muted uppercase">Member · {formatMemberCode(member.code)}</p>
            <h1 className="mb-4 font-display text-4xl leading-tight font-bold">{member.name}</h1>
            <MemberCard card={member.card} />
            <button type="button" className="btn btn-white mt-6" onClick={() => setMember(null)}>
              Next Member
            </button>
          </div>
          <GivePanel program={business.program} member={member} onSaved={saved} />
          <RedeemPanel member={member} onSaved={saved} />
        </div>
      ) : (
        <FindMember businessSlug={business.slug} onFound={setMember} />
      )}
      {toast && (
        <p key={toast.key} role="status" className="toast">
          {toast.text}
        </p>
      )}
    </OwnerShell>
  );
}

/** The scanner and the typed code. Counter mode never creates a Card: a Member without one gets told how to join. */
function FindMember({ businessSlug, onFound }: { businessSlug: string | null; onFound: (m: CounterMember) => void }) {
  const [typed, setTyped] = useState("");
  const [finding, setFinding] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const find = async (code: string) => {
    if (finding) return;
    setFinding(true);
    setProblem(null);
    try {
      onFound(await api<CounterMember>(`/counter/members/${code}`, { token: ownerSession.get() }));
    } catch (err) {
      setProblem(errorMessage(err));
      setFinding(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const code = typed.replace(/\D/g, "");
    if (code.length !== 6) setProblem("Type the 6 digits under the Member's Card QR");
    else void find(code);
  };

  return (
    <div className="grid items-start gap-10 md:grid-cols-[minmax(0,420px)_1fr]">
      <div className="overflow-hidden rounded-card border-[2.5px] border-ink bg-ink shadow-sticker-lg">
        <CardQrScanner onCode={find} />
      </div>
      <div>
        <h1 className="font-display text-4xl font-bold">Counter mode</h1>
        <p className="mt-3 text-lg font-semibold text-muted">
          Hold the Member&apos;s Card QR up to the camera, or type the 6-digit code under it.
        </p>
        <form className="mt-6" onSubmit={submit}>
          <label htmlFor="member-code" className="font-display text-lg font-semibold">
            Member code
          </label>
          <div className="mt-2 flex gap-3">
            <input
              id="member-code"
              className="field font-display text-3xl tracking-[.18em]"
              inputMode="numeric"
              autoComplete="off"
              placeholder="123 456"
              maxLength={7}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              aria-invalid={problem ? true : undefined}
            />
            <button type="submit" className="btn btn-mango w-auto shrink-0 px-8" disabled={finding}>
              {finding ? "Finding…" : "Find"}
            </button>
          </div>
        </form>
        {problem && (
          <p role="alert" className="mt-5 rounded-button border-[2.5px] border-error bg-surface px-4 py-3 text-lg font-bold text-error">
            {problem}
          </p>
        )}
        <div className="mt-10 flex flex-wrap gap-4">
          <Link href="/join-qr" className="btn btn-white w-auto px-6">
            Show your Join QR
          </Link>
          {businessSlug && (
            <a href={`/b/${businessSlug}`} target="_blank" rel="noreferrer" className="btn btn-white w-auto px-6">
              Open your Business page
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

type PanelProps = { member: CounterMember; onSaved: (result: CounterResult) => void };

/** Saves a Give or a Redeem, keeping its own error and the double-tap guard. */
function useSave(onSaved: (result: CounterResult) => void) {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const save = async (path: string, body: object, after: () => void) => {
    if (saving) return;
    setSaving(true);
    setProblem(null);
    try {
      onSaved(await api<CounterResult>(path, { body, token: ownerSession.get() }));
      after();
    } catch (err) {
      setProblem(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  return { saving, problem, save };
}

/**
 * Give: an Item button per Item, where each tap adds 1 and the × takes 1 off, a live preview of what
 * the Visit earns, and one Confirm. A Program with only every-Visit Stamp goals and no Points gets one
 * big Give Stamp button instead.
 */
function GivePanel({ program, member, onSaved }: PanelProps & { program: Program }) {
  const [order, setOrder] = useState<Taps>({});
  const { saving, problem, save } = useSave(onSaved);
  const give = () => save("/counter/visits", { code: member.code, items: toCounts(order) }, () => setOrder({}));

  if (givesStampOnly(program)) {
    return (
      <Panel title="Give" hint={`Every Visit earns ${earnedLine(givePreview(program, {}))}.`}>
        <button type="button" className="btn btn-mango py-10 text-4xl" onClick={give} disabled={saving}>
          {saving ? "Giving…" : "Give Stamp"}
        </button>
        <Problem text={problem} />
      </Panel>
    );
  }

  // With Item buttons on screen, a Visit needs an Item: an empty order is most likely a second tap on
  // Confirm, even where every Visit earns a Stamp.
  const earned = Object.keys(order).length > 0 ? givePreview(program, order) : [];

  return (
    <Panel title="Give" hint="Tap each Item bought.">
      <div className="grid grid-cols-2 gap-3">
        {program.items.map((item) => (
          <Pick
            key={item.id}
            name={item.name}
            detail={itemEarns(program, item.id).join(" · ") || "Earns nothing"}
            count={order[item.id] ?? 0}
            onAdd={() => setOrder((o) => withCount(o, item.id, 1))}
            onRemove={() => setOrder((o) => withCount(o, item.id, -1))}
          />
        ))}
      </div>
      <Total>{earned.length ? earnedLine(earned) : "Tap the Items bought"}</Total>
      <button type="button" className="btn btn-mango" onClick={give} disabled={saving || earned.length === 0}>
        {saving ? "Giving…" : "Confirm"}
      </button>
      <Problem text={problem} />
    </Panel>
  );
}

/**
 * Redeem: every Reward the Card can afford right now. Staff can pick several, the same Points Reward
 * more than once included, while the running total stays within each balance. One Confirm.
 */
function RedeemPanel({ member, onSaved }: PanelProps) {
  const [picks, setPicks] = useState<Taps>({});
  const { saving, problem, save } = useSave(onSaved);
  const { card } = member;
  const affordable = card.rewards.filter((r) => r.affordable > 0);

  if (affordable.length === 0) {
    return (
      <Panel title="Redeem" hint="Nothing to Redeem yet.">
        <Total>{nearestRewardLine(card)}</Total>
      </Panel>
    );
  }

  const picked = (r: CardReward) => picks[r.id] ?? 0;
  const pointsSpent = affordable.filter((r) => r.kind === "points").reduce((sum, r) => sum + r.cost * picked(r), 0);
  // A Stamp goal's Reward has the goal's id, so only its own picks use its Stamps.
  const canAdd = (r: CardReward) => (r.kind === "stamps" ? picked(r) < r.affordable : pointsSpent + r.cost <= r.have);
  const redeem = () => save("/counter/redeems", { code: member.code, rewards: toCounts(picks) }, () => setPicks({}));

  return (
    <Panel title="Redeem" hint="Tap each Reward to take.">
      <div className="flex flex-col gap-3">
        {affordable.map((r) => (
          <Pick
            key={r.id}
            name={r.name}
            detail={costLabel(r, card)}
            count={picked(r)}
            disabled={!canAdd(r)}
            onAdd={() => setPicks((p) => withCount(p, r.id, 1))}
            onRemove={() => setPicks((p) => withCount(p, r.id, -1))}
          />
        ))}
      </div>
      <Total>{runningTotal(affordable, picks, pointsSpent, card)}</Total>
      <button type="button" className="btn btn-mango" onClick={redeem} disabled={saving || Object.keys(picks).length === 0}>
        {saving ? "Redeeming…" : "Confirm"}
      </button>
      <Problem text={problem} />
    </Panel>
  );
}

const goalName = (card: CardShape, goalId: string) => card.goals.find((g) => g.id === goalId)?.name ?? "";

/** "10 Suki Cuts Stamps" or "50 pts" */
const costLabel = (r: CardReward, card: CardShape) =>
  r.kind === "stamps" ? `${r.cost} ${goalName(card, r.id)} Stamps` : `${formatNumber(r.cost)} pts`;

/** One "used of balance" per balance the listed Rewards draw on: "10 of 12 Latte Lover Stamps · 100 of 130 pts". */
function runningTotal(rewards: CardReward[], picks: Taps, pointsSpent: number, card: CardShape) {
  const parts = rewards
    .filter((r) => r.kind === "stamps")
    .map((r) => `${r.cost * (picks[r.id] ?? 0)} of ${r.have} ${goalName(card, r.id)} Stamps`);
  if (rewards.some((r) => r.kind === "points")) {
    parts.push(`${formatNumber(pointsSpent)} of ${formatNumber(card.points ?? 0)} pts`);
  }
  return parts.join(" · ");
}

/** The toast after a save: "Given: +1 Balik-Balik · +2 Latte Lover · +12 pts" or "Redeemed: Libreng gupit, ₱50 off". */
function activityLine(activity: Activity, card: CardShape) {
  if (activity.kind === "visit") {
    const earned: Earned[] = Object.entries(activity.stampsAdded).map(([goalId, n]) => ({
      key: goalId,
      label: `+${n} ${goalName(card, goalId)}`,
    }));
    if (activity.pointsAdded) earned.push({ key: "points", label: `+${formatNumber(activity.pointsAdded)} pts` });
    return `Given: ${earnedLine(earned)}`;
  }
  const names = activity.rewards.map(({ id, qty }) => {
    const name = card.rewards.find((r) => r.id === id)?.name ?? id;
    return qty > 1 ? `${qty} × ${name}` : name;
  });
  return `Redeemed: ${names.join(", ")}`;
}

function Panel({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="sticker flex flex-col gap-4 bg-surface p-5">
      <div>
        <h2 className="font-display text-3xl font-bold">{title}</h2>
        <p className="font-bold text-muted">{hint}</p>
      </div>
      {children}
    </section>
  );
}

/** An Item or Reward button: each tap adds 1, and the small × takes 1 off. */
function Pick({
  name,
  detail,
  count,
  disabled = false,
  onAdd,
  onRemove,
}: {
  name: string;
  detail: string;
  count: number;
  disabled?: boolean;
  onAdd: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onAdd}
        disabled={disabled}
        className={`flex min-h-[84px] w-full flex-col justify-center rounded-button border-[2.5px] border-ink px-4 py-3 text-left shadow-sticker active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-ink)] disabled:cursor-not-allowed ${
          count > 0 ? "bg-primary" : "bg-paper"
        } ${disabled && count === 0 ? "opacity-50" : ""}`}
      >
        <b className="pr-12 font-display text-xl leading-tight font-semibold">{name}</b>
        <span className="pr-12 text-sm font-bold">{detail}</span>
      </button>
      {count > 0 && (
        <>
          <span
            aria-label={`${count} ${name}`}
            className="pointer-events-none absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-ink font-display text-xl font-bold text-white"
          >
            {count}
          </span>
          <button
            type="button"
            aria-label={`Take one ${name} off`}
            onClick={onRemove}
            className="absolute -top-3 -left-3 grid size-8 place-items-center rounded-full border-[2.5px] border-ink bg-surface font-display text-lg leading-none font-bold shadow-[0_2px_0_var(--color-ink)]"
          >
            ×
          </button>
        </>
      )}
    </div>
  );
}

function Total({ children }: { children: ReactNode }) {
  return (
    <p aria-live="polite" className="min-h-[56px] rounded-button bg-paper px-4 py-3 font-display text-xl font-bold">
      {children}
    </p>
  );
}

function Problem({ text }: { text: string | null }) {
  return text ? (
    <p role="alert" className="font-bold text-error">
      {text}
    </p>
  ) : null;
}
