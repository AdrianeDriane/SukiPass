import { Logo } from "@/components/logo";

// Placeholder until the Member path ticket builds the Wallet.
export default function Wallet() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col px-5 pt-[max(env(safe-area-inset-top),20px)]">
      <Logo size={32} />
      <h1 className="mt-6 font-display text-[34px] font-bold">Your Wallet</h1>
      <p className="mt-2 font-bold text-muted">Adding Cards to your Wallet is coming soon.</p>
    </main>
  );
}
