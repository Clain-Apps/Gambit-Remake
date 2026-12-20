import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { gambitFontVariables } from "@/client/ui/gambit-fonts";
import "./globals.css";

export const metadata: Metadata = {
  description: "Manage fighters, place bets, and outwit rival managers.",
  title: "Gambit",
};

// Reaches under a phone's notch and home bar; each screen pads itself with the safe-area insets.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#080c11",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={gambitFontVariables}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
