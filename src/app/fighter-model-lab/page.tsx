import type { Metadata } from "next";
import { BehindLabDoor } from "@/app/behind-lab-door";
import { FighterModelLab } from "@/client/ui/fighter-model-lab/fighter-model-lab";

export const metadata: Metadata = {
  title: "Fighter models",
  description: "See every fighter model, physique and stance, and what art is missing.",
  robots: { index: false },
};

// A tool for developing the game. The dev dashboard links here.
export default function FighterModelLabPage() {
  return (
    <main id="main">
      <BehindLabDoor>
        <FighterModelLab />
      </BehindLabDoor>
    </main>
  );
}
