"use client";

import { useState, type FormEvent } from "react";
import { ApiError, api } from "@/lib/api";
import { memberSession, type MemberSession } from "@/lib/member-session";
import type { MemberSignIn } from "@/lib/types";

/**
 * Name and mobile: signs a Member up, or back in when the mobile already has a Wallet (the API keeps
 * the name it has). Saves the sign-in, then hands it to `onSignedIn` to carry on, such as adding the
 * Card. A refusal from either step shows under the fields.
 */
export function MemberSignUpForm({
  submitLabel,
  onSignedIn,
}: {
  submitLabel: string;
  onSignedIn: (session: MemberSession) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const session = await api<MemberSignIn>("/members", { body: { name, mobile } });
      memberSession.set(session);
      await onSignedIn(session);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? { message: err.message, field: err.issues[0]?.path }
          : { message: "Something went wrong" },
      );
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 font-bold">
        Your name
        <input
          className="field"
          autoComplete="name"
          required
          maxLength={40}
          value={name}
          aria-invalid={error?.field === "name" || undefined}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1.5 font-bold">
        Mobile number
        <input
          className="field"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0917 555 0123"
          required
          value={mobile}
          aria-invalid={error?.field === "mobile" || undefined}
          onChange={(e) => setMobile(e.target.value)}
        />
      </label>
      <p className="text-sm font-semibold text-muted">Been here before? Use the same mobile and your Wallet comes back.</p>
      {error && (
        <p role="alert" className="font-bold text-error">
          {error.message}
        </p>
      )}
      <button type="submit" className="btn btn-mango mt-1" disabled={busy}>
        {busy ? "One moment…" : submitLabel}
      </button>
    </form>
  );
}
