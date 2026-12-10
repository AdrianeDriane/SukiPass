// Both point at the laptop's network IP (web/.env.local), never localhost, so the phone can use them.
// next.config.ts refuses to start without them.
export const API_URL = process.env.NEXT_PUBLIC_API_URL!;
/** The web app's own network address. The Join QR is built from this, never from window.location. */
export const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL!;
