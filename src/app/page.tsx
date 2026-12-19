import { LandingPage } from "@/client/ui/landing-page/landing-page";
import type { Metadata } from "next";
import { loadAppConfig } from "../configuration";
import { ThemeSwitch } from "./theme-switch";

export function generateMetadata(): Metadata {
  const { APP_NAME } = loadAppConfig();

  return {
    description: `${APP_NAME}: create a game, invite rival managers, and chat in the lobby.`,
    title: APP_NAME,
  };
}

export default function HomePage() {
  const { APP_NAME } = loadAppConfig();

  return (
    <>
      <header className="page-header">
        <p className="page-kicker">{APP_NAME}</p>
        <ThemeSwitch />
      </header>
      <main id="main" className="page-main">
        <LandingPage />
      </main>
    </>
  );
}
