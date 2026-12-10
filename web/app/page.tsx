import Link from "next/link";
import { Logo } from "@/components/logo";

// Placeholder until the Owner path ticket builds the full landing page.
export default function Landing() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-8 px-6 py-12">
      <Logo size={44} />
      <h1 className="font-display text-5xl leading-[1.05] font-bold">
        Every suki has a drawer of paper stamp cards. Put yours on their phone.
      </h1>
      <div className="flex flex-wrap items-center gap-5">
        <Link href="/signup" className="btn btn-mango w-auto px-8">
          Simulan na
        </Link>
        <Link href="/signin" className="font-display text-lg font-semibold underline underline-offset-4">
          Sign in
        </Link>
      </div>
    </main>
  );
}
