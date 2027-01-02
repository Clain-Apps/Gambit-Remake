import type { Metadata } from "next";
import { BehindLabDoor } from "@/app/behind-lab-door";
import { CinematicLab } from "@/client/ui/cinematic-lab/cinematic-lab";

export const metadata: Metadata = {
  title: "Cinematic lab",
  description: "Watch any of the end-game cinematics without playing up to it.",
  robots: { index: false },
};

// A tool for developing the game. The dev dashboard links here.
export default function CinematicLabPage() {
  return (
    <main id="main">
      <BehindLabDoor>
        <CinematicLab />
      </BehindLabDoor>
    </main>
  );
}
