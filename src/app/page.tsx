import type { Metadata } from "next";
import { Gambit } from "@/client/ui/gambit";
import { loadAppConfig } from "@/configuration";

export function generateMetadata(): Metadata {
  const { APP_NAME } = loadAppConfig();

  return {
    description: `${APP_NAME}: create a game, invite rival managers, and chat in the lobby.`,
    title: APP_NAME,
  };
}

// Each screen is full-bleed and draws its own scene.
export default function HomePage() {
  return (
    <main id="main">
      <Gambit />
    </main>
  );
}
