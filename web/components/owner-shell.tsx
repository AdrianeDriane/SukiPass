"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ownerSession } from "@/lib/owner-session";

/** The onboarded owner's screens, in the order the nav lists them. */
const SCREENS = [
  { href: "/counter", label: "Counter mode" },
  { href: "/join-qr", label: "Join QR" },
  { href: "/dashboard", label: "Dashboard" },
] as const;

type Screen = (typeof SCREENS)[number]["href"];

/**
 * The laptop's frame around the owner's screens: cream and ink, with sign-out. `current` names the
 * screen shown, and gives an onboarded owner the nav between Counter mode, the Join QR and the
 * dashboard. `wide` gives a screen the laptop's full width, so Counter mode fits on one screen.
 */
export function OwnerShell({
  who,
  current,
  wide = false,
  children,
}: {
  who?: string | null;
  current?: Screen;
  wide?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <div className="min-h-dvh">
      <header className="flex items-center gap-4 border-b-[2.5px] border-ink px-6 py-4">
        <Link href="/">
          <Logo size={34} />
        </Link>
        {current && (
          <nav className="ml-4 flex gap-2">
            {SCREENS.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                aria-current={s.href === current ? "page" : undefined}
                className="rounded-full border-[2.5px] border-ink bg-surface px-4 py-1.5 font-bold shadow-sticker aria-[current=page]:bg-ink aria-[current=page]:text-white"
              >
                {s.label}
              </Link>
            ))}
          </nav>
        )}
        {who && <span className="ml-auto font-display text-lg font-semibold">{who}</span>}
        <button
          type="button"
          className={`${who ? "" : "ml-auto "}rounded-full border-[2.5px] border-ink bg-surface px-4 py-1.5 font-bold shadow-sticker`}
          onClick={() => {
            ownerSession.clear();
            router.replace("/signin");
          }}
        >
          Sign out
        </button>
      </header>
      <main className={`mx-auto px-6 py-10 ${wide ? "max-w-7xl" : "max-w-5xl"}`}>{children}</main>
    </div>
  );
}

export function OwnerLoading({ error }: { error: string | null }) {
  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center font-bold text-muted">
      {error ?? "Loading…"}
    </div>
  );
}
