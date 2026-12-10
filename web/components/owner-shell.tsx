"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ownerSession } from "@/lib/owner-session";

/** The laptop's frame around the owner's screens: cream and ink, with sign-out. */
export function OwnerShell({ who, children }: { who?: string | null; children: ReactNode }) {
  const router = useRouter();
  return (
    <div className="min-h-dvh">
      <header className="flex items-center gap-4 border-b-[2.5px] border-ink px-6 py-4">
        <Link href="/">
          <Logo size={34} />
        </Link>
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
      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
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
