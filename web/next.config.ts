import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const webUrl = process.env.NEXT_PUBLIC_WEB_URL;
if (!apiUrl || !webUrl) {
  // A missing value would quietly leave the phone pointing nowhere: fail loudly instead.
  throw new Error(
    "Set NEXT_PUBLIC_API_URL and NEXT_PUBLIC_WEB_URL in web/.env.local to the laptop's network IP (see web/.env.example).",
  );
}

const nextConfig: NextConfig = {
  // Lets the phone load the dev server's files over the hotspot at the laptop's IP.
  allowedDevOrigins: [new URL(webUrl).hostname],
  // Don't let `next dev` write its own AGENTS.md into the app.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
