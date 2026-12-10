"use client";

import Link from "next/link";
import { Card } from "@/components/card";
import { OwnerLoading, OwnerShell } from "@/components/owner-shell";
import { useOwnerBusiness } from "@/lib/use-owner-business";

// Placeholder until the Counter mode ticket builds Give and Redeem.
export default function Counter() {
  const { business, error } = useOwnerBusiness("onboarded");
  if (!business?.program) return <OwnerLoading error={error} />;
  const { program } = business;

  return (
    <OwnerShell who={business.name}>
      <div className="grid items-start gap-10 md:grid-cols-[360px_1fr]">
        <Card
          business={{ name: business.name ?? "", logo: business.logo, color: business.color ?? "#FFFFFF", shopType: program.shopType }}
          goals={program.stampGoals.map((g) => ({ id: g.id, name: g.name, count: 0, fill: g.fill }))}
          points={program.pointsOn ? 0 : null}
        />
        <div>
          <h1 className="font-display text-4xl font-bold">Counter mode</h1>
          <p className="mt-3 text-lg font-semibold text-muted">Giving Stamps and Points is coming soon.</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/join-qr" className="btn btn-white w-auto px-6">
              Show your Join QR
            </Link>
            {business.slug && (
              <Link href={`/b/${business.slug}`} className="btn btn-white w-auto px-6">
                Open your Business page
              </Link>
            )}
          </div>
        </div>
      </div>
    </OwnerShell>
  );
}
