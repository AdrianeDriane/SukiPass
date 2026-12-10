import Link from "next/link";
import { Card, type CardProps } from "@/components/card";
import { CheckIcon } from "@/components/icons";
import { Logo, Mark } from "@/components/logo";

// The landing page, for Business owners. Every line of copy is fixed in "Landing page copy and
// pricing tiers" (#8); only "Simulan na" and the closing line are Taglish.

// The seeded Cards, as Bea's Wallet starts the demo. Logos come from the API's /uploads.
const HERO_CARDS: CardProps[] = [
  {
    business: { name: "Tsaa Mo", logo: "/uploads/logos/tsaa-mo.svg", color: "#A68BD8", shopType: "Milk tea" },
    goals: [{ id: "sip-suki", name: "Sip Suki", count: 5, fill: 8 }],
    points: null,
  },
  {
    business: {
      name: "Tinta Ink Studio",
      logo: "/uploads/logos/tinta-ink-studio.svg",
      color: "#232326",
      shopType: "Tattoo studio",
    },
    goals: [],
    points: 180,
  },
  {
    business: { name: "Gupit Kanto", logo: "/uploads/logos/gupit-kanto.svg", color: "#C8323C", shopType: "Barbershop" },
    goals: [{ id: "suki-cuts", name: "Suki Cuts", count: 9, fill: 10 }],
    points: 35,
  },
];

// Back to front: each Card fans out from a point below the stack, like a hand of cards.
// Each one sits lower than the one behind it, so every Card's logo and name peek out on top.
const FAN = [
  "top-0 -translate-x-[12%] -rotate-[7deg]",
  "top-[78px] translate-x-[2%] rotate-[2deg]",
  "top-[156px] translate-x-[10%] -rotate-[3deg]",
];

const STEPS = [
  {
    title: "Set up your Card.",
    body: "Add your logo and color, then pick a ready-made Program for your kind of shop. It takes about 5 minutes.",
  },
  {
    title: "Put up your Join QR.",
    body: "Your suki scan it with their phone camera. There's no app to download.",
  },
  {
    title: "Give Stamps at the counter.",
    body: "Scan their Card QR to give Stamps and Points. Rewards unlock right on their phone.",
  },
];

const EVERY_TIER = ["Stamp goals and Points", "Join QR", "Counter mode", "Dashboard"];

const TIERS = [
  { name: "Libre", price: 0, line: "For your first suki", members: "Up to 50 Members", soon: [] },
  { name: "Negosyo", price: 299, line: "About ₱10 a day", members: "Up to 500 Members", soon: [], popular: true },
  {
    name: "Asenso",
    price: 799,
    line: "For shops that keep growing",
    members: "Unlimited Members",
    soon: ["Multiple branches", "Staff accounts"],
  },
];

function SimulanNa({ className = "" }: { className?: string }) {
  return (
    <Link href="/signup" className={`btn btn-mango w-auto px-8 ${className}`}>
      Simulan na
    </Link>
  );
}

export default function Landing() {
  return (
    <div className="overflow-x-clip">
      <header className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-5 sm:px-6">
        <Link href="/" aria-label="SukiPass home">
          <Logo size={38} />
        </Link>
        <nav className="ml-auto flex items-center gap-4 font-display text-lg font-semibold whitespace-nowrap sm:gap-6">
          <a href="#pricing" className="hover:underline hover:underline-offset-4">
            Pricing
          </a>
          <Link
            href="/signin"
            className="rounded-full border-[2.5px] border-ink bg-surface px-5 py-1.5 shadow-sticker active:translate-y-[3px] active:shadow-none"
          >
            Sign in
          </Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-6 pt-10 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div>
            <h1 className="font-display text-5xl leading-[1.04] font-bold tracking-tight text-balance sm:text-6xl">
              Every suki has a drawer of paper stamp cards. Put yours on their phone.
            </h1>
            <p className="mt-6 max-w-[34rem] text-xl leading-relaxed font-semibold text-muted">
              SukiPass gives your shop its own Card on your regulars&apos; phones, with Stamps, Points and Rewards. No
              app to download. Free to start.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <SimulanNa />
              <Link href="/signin" className="font-display text-lg font-semibold underline underline-offset-4">
                Sign in
              </Link>
            </div>
          </div>

          <div
            role="img"
            aria-label="Cards from Gupit Kanto, Tinta Ink Studio and Tsaa Mo"
            className="relative mx-auto h-[450px] w-full max-w-[330px] origin-top scale-[0.8] sm:h-[560px] sm:scale-100"
          >
            {HERO_CARDS.map((card, i) => (
              <div key={card.business.name} className={`absolute inset-x-0 ${FAN[i]}`}>
                <Card {...card} />
              </div>
            ))}
          </div>
        </section>

        <section className="border-y-[2.5px] border-ink bg-surface">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <h2 className="font-display text-4xl font-bold sm:text-5xl">Up and running in 3 steps.</h2>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step.title} className="sticker flex flex-col gap-3 bg-paper p-6">
                  <span className="grid size-12 place-items-center rounded-full border-[2.5px] border-ink bg-ink font-display text-2xl font-bold text-paper">
                    {i + 1}
                  </span>
                  <h3 className="mt-2 font-display text-2xl leading-tight font-bold">{step.title}</h3>
                  <p className="text-lg leading-relaxed font-semibold text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="pricing" className="mx-auto max-w-6xl scroll-mt-6 px-6 py-20">
          <h2 className="font-display text-4xl font-bold sm:text-5xl">Pay as your suki grow.</h2>
          <div className="mt-12 grid gap-7 md:grid-cols-3">
            {TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`relative flex flex-col rounded-card border-[2.5px] border-ink bg-surface p-7 ${
                  tier.popular ? "shadow-sticker-lg md:-translate-y-3" : "shadow-sticker"
                }`}
              >
                {tier.popular && (
                  <span className="absolute -top-4 left-6 rounded-full border-[2.5px] border-ink bg-accent px-3 py-0.5 font-display text-base font-semibold">
                    Most popular
                  </span>
                )}
                <h3 className="font-display text-3xl font-bold">{tier.name}</h3>
                <p className="mt-1 font-bold text-muted">{tier.line}</p>
                <p className="mt-5 flex items-baseline gap-1.5">
                  <b className="font-display text-5xl font-bold">₱{tier.price}</b>
                  <span className="text-lg font-bold text-muted">/ month</span>
                </p>
                <p className="mt-5 rounded-button border-[2.5px] border-ink bg-paper px-3.5 py-2 font-display text-xl font-semibold">
                  {tier.members}
                </p>
                <ul className="mt-5 flex flex-col gap-2.5 text-lg font-semibold">
                  {EVERY_TIER.map((feature) => (
                    <li key={feature} className="flex items-center gap-2.5">
                      <Tick />
                      {feature}
                    </li>
                  ))}
                  {tier.soon.map((feature) => (
                    <li key={feature} className="flex items-center gap-2.5 text-muted">
                      <Soon />
                      {feature}
                      <span className="rounded-full border-2 border-current px-2 text-sm font-bold">Soon</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  <SimulanNa className="w-full" />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-ink text-paper">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-6 py-24 text-center">
            <Mark size={64} />
            <p className="font-display text-5xl leading-tight font-bold sm:text-7xl">Bawat balik, may stamp.</p>
            <p className="text-xl font-semibold opacity-85">Every visit counts.</p>
            {/* On ink, the sticker outline and shadow switch to cream so the button still stands off the band. */}
            <SimulanNa className="mt-4 border-paper shadow-[0_4px_0_var(--color-paper)]" />
          </div>
        </section>
      </main>

      <footer className="px-6 py-8 text-center font-semibold text-muted">© 2026 SukiPass · Made in the Philippines</footer>
    </div>
  );
}

function Tick() {
  return (
    <span className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-success">
      <CheckIcon color="#FFFFFF" size="70%" />
    </span>
  );
}

/** Not built yet: an empty, dashed slot, like a Stamp still to come. */
function Soon() {
  return <span className="size-6 shrink-0 rounded-full border-2 border-dashed border-current" />;
}
