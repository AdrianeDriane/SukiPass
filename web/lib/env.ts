// Points at the laptop's network IP (web/.env.local), never localhost, so the phone can use it.
// next.config.ts refuses to start without it.
export const API_URL = process.env.NEXT_PUBLIC_API_URL!;
