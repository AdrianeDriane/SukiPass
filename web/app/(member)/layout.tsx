import { MemberLive } from "@/components/member-live";

// The Member's phone screens: the Wallet and the Business pages. One live poll runs across all of
// them, so a Give or Redeem at the counter plays whichever screen is open.
export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return <MemberLive>{children}</MemberLive>;
}
