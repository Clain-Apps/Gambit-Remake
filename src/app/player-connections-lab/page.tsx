import type { Metadata } from "next";
import { PlayerConnectionsLab } from "@/client/ui/player-connections-lab/player-connections-lab";

export const metadata: Metadata = {
  title: "Player connections",
  description: "Who is connected, and what is known about their accounts.",
  robots: { index: false },
};

// A tool for running the game. The dev dashboard links here.
export default function PlayerConnectionsLabPage() {
  return (
    <main id="main">
      <PlayerConnectionsLab />
    </main>
  );
}
