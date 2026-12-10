// The owner token lives in sessionStorage: one sign-in per browser tab, so two Businesses can be
// signed in side by side on the laptop.
const KEY = "sukipass.owner";

export const ownerSession = {
  get: () => (typeof window === "undefined" ? null : sessionStorage.getItem(KEY)),
  set: (token: string) => sessionStorage.setItem(KEY, token),
  clear: () => sessionStorage.removeItem(KEY),
};
