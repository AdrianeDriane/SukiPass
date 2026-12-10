"use client";

import { OwnerLoading, OwnerShell } from "@/components/owner-shell";
import { useOwnerBusiness } from "@/lib/use-owner-business";

// Placeholder until the Owner path ticket builds the onboarding wizard.
export default function Onboarding() {
  const { business, error } = useOwnerBusiness("onboarding");
  if (!business) return <OwnerLoading error={error} />;

  return (
    <OwnerShell who={business.email}>
      <h1 className="font-display text-4xl font-bold">Set up your Card</h1>
      <p className="mt-3 text-lg font-semibold text-muted">
        Your Business has no Program yet. Onboarding is coming soon.
      </p>
    </OwnerShell>
  );
}
