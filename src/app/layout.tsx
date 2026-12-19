import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RegisterAppElements } from "./register-app-elements";
import "./globals.css";

export const metadata: Metadata = {
  description: "Manage fighters, place bets, and outwit rival managers.",
  title: "Gambit",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <RegisterAppElements />
        <af-theme name="light">
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          {children}
        </af-theme>
      </body>
    </html>
  );
}
