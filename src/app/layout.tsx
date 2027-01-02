import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { RegisterServiceWorker } from "@/client/install-on-phone/register-service-worker";
import { gambitFontVariables } from "@/client/ui/gambit-fonts";
import "./globals.css";

export const metadata: Metadata = {
  description: "Manage fighters, place bets, and outwit rival managers.",
  title: "Gambit",
  applicationName: "Gambit",
  // A private test for invited adults is not something to be found by searching.
  robots: { index: false, follow: false },
  // Opened from an iPhone's home screen, the game runs without the browser around it.
  appleWebApp: { capable: true, title: "Gambit", statusBarStyle: "black-translucent" },
  other: { "apple-mobile-web-app-capable": "yes" },
};

// Reaches under a phone's notch and home bar; each screen pads itself with the safe-area insets.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // A phone's keyboard makes the screen shorter instead of covering the box being typed in.
  interactiveWidget: "resizes-content",
  themeColor: "#070a16",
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
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
