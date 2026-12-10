import type { Metadata, Viewport } from "next";
import { Fredoka, Quicksand } from "next/font/google";
import "./globals.css";

// latin-ext holds Quicksand's ₱, which the display stack falls back to (Fredoka has none).
const fredoka = Fredoka({ subsets: ["latin", "latin-ext"], weight: ["600", "700"], variable: "--font-fredoka" });
const quicksand = Quicksand({ subsets: ["latin", "latin-ext"], weight: ["500", "600", "700"], variable: "--font-quicksand" });

export const metadata: Metadata = {
  title: "SukiPass: digital stamp cards for Philippine shops",
};

export const viewport: Viewport = {
  themeColor: "#FFF6E5",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fredoka.variable} ${quicksand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
