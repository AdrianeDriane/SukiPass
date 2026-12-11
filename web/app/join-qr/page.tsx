"use client";

import Link from "next/link";
import { BrandQr } from "@/components/brand-qr";
import { LogoBadge } from "@/components/card";
import { OwnerLoading, OwnerShell } from "@/components/owner-shell";
import { textOn } from "@/lib/color";
import { WEB_URL } from "@/lib/env";
import { useOwnerBusiness } from "@/lib/use-owner-business";

// The Join QR a Business puts up at its counter. It encodes the web app's network address from
// config, never window.location: the laptop shows this page from localhost, which on the phone would
// mean the phone itself.
export default function JoinQr() {
  const { business, error } = useOwnerBusiness("onboarded");
  if (!business?.slug || !business.color) return <OwnerLoading error={error} />;

  const url = `${WEB_URL}/b/${business.slug}`;
  const name = business.name ?? "";
  const text = textOn(business.color);

  return (
    <OwnerShell who={name} current="/join-qr">
      <div className="flex flex-col items-center">
        <section
          className="flex flex-col items-center rounded-card border-[2.5px] border-ink px-6 pt-5 pb-6 text-center shadow-sticker-lg sm:px-8"
          style={{ background: business.color, color: text }}
        >
          <div className="flex items-center gap-3">
            <LogoBadge name={name} logo={business.logo} color={business.color} text={text} />
            <b className="font-display text-3xl leading-tight font-bold">{name}</b>
          </div>
          <p className="mt-2 font-display text-xl font-semibold">Scan to add our Card to your Wallet</p>
          {/* As big as the screen allows, so the QR and its address both fit without scrolling. */}
          <div
            className="mt-4 rounded-button border-[2.5px] border-ink bg-surface p-4 sm:p-5"
            style={{ width: "min(100%, 460px, max(280px, calc(100dvh - 350px)))" }}
          >
            <BrandQr data={url} color={business.color} logo={business.logo} size={420} label={`Join QR for ${name}`} />
          </div>
          <p className="mt-3 text-sm font-bold opacity-85">No camera? Type this in your browser:</p>
          <p className="font-display text-2xl font-bold break-all select-all">{url}</p>
        </section>

        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link href="/counter" className="btn btn-mango w-auto px-7">
            Open Counter mode
          </Link>
          <a href={`/b/${business.slug}`} target="_blank" rel="noreferrer" className="btn btn-white w-auto px-7">
            Open your Business page
          </a>
        </div>
      </div>
    </OwnerShell>
  );
}
