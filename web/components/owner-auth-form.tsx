"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/logo";
import { ApiError, api } from "@/lib/api";
import { ownerSession } from "@/lib/owner-session";

type Mode = "signup" | "signin";

const MODES = {
  signup: {
    route: "/auth/signup",
    password: { autoComplete: "new-password", minLength: 6 },
    title: "Create your Business account",
    submit: "Create account",
    other: { text: "Already on SukiPass?", link: "Sign in", href: "/signin" },
  },
  signin: {
    route: "/auth/login",
    password: { autoComplete: "current-password", minLength: undefined },
    title: "Sign in to your Business",
    submit: "Sign in",
    other: { text: "New to SukiPass?", link: "Create an account", href: "/signup" },
  },
} as const;

export function OwnerAuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const form = MODES[mode];

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { token, onboarded } = await api<{ token: string; onboarded: boolean }>(
        form.route,
        { body: { email, password } },
      );
      ownerSession.set(token);
      // An owner whose Business has no Program yet always goes back to onboarding.
      router.replace(onboarded ? "/counter" : "/onboarding");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <Link href="/" className="self-start">
        <Logo size={36} />
      </Link>
      <form onSubmit={submit} className="sticker mt-8 flex flex-col gap-4 bg-surface p-6 shadow-sticker-lg">
        <h1 className="font-display text-3xl leading-tight font-bold">{form.title}</h1>
        <label className="flex flex-col gap-1.5 font-bold">
          Email
          <input
            className="field"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5 font-bold">
          Password
          <input
            className="field"
            type="password"
            autoComplete={form.password.autoComplete}
            required
            minLength={form.password.minLength}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="font-bold text-error">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-mango mt-2" disabled={busy}>
          {busy ? "One moment…" : form.submit}
        </button>
      </form>
      <p className="mt-6 text-center font-bold text-muted">
        {form.other.text}{" "}
        <Link href={form.other.href} className="text-ink underline underline-offset-4">
          {form.other.link}
        </Link>
      </p>
    </main>
  );
}
