import type { MemberSignIn } from "./types";

// The Member's sign-in lives in localStorage with a long expiry, so the Wallet stays signed in across
// visits in Safari. It keeps the name and 6-digit code beside the token: the Card QR shows the code
// straight away, with no call to the API.
const KEY = "sukipass.member";

export type MemberSession = MemberSignIn;

export const memberSession = {
  get(): MemberSession | null {
    if (typeof window === "undefined") return null;
    try {
      const session = JSON.parse(localStorage.getItem(KEY) ?? "null");
      return session?.token && session.code ? session : null;
    } catch {
      return null;
    }
  },
  set: (session: MemberSession) => localStorage.setItem(KEY, JSON.stringify(session)),
  clear: () => localStorage.removeItem(KEY),
};
