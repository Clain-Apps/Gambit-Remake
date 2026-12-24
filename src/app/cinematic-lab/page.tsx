import type { Metadata } from "next";
import { CinematicLab } from "@/client/ui/cinematic-lab/cinematic-lab";

export const metadata: Metadata = {
  title: "Cinematic lab",
  description: "Watch any of the end-game cinematics without playing up to it.",
  robots: { index: false },
};

// A tool for developing the game. Nothing in the game links here.
export default function CinematicLabPage() {
  return (
    <main id="main">
      <CinematicLab />
    </main>
  );
}
