import type { Metadata } from "next";
import { BehindLabDoor } from "@/app/behind-lab-door";
import { FightLab } from "@/client/ui/fight-lab/fight-lab";

export const metadata: Metadata = {
  title: "Fight lab",
  description: "Set up any fight, watch it, and see what each fighter was thinking.",
  robots: { index: false },
};

// A tool for developing the game. The dev dashboard links here.
export default function FightLabPage() {
  return (
    <main id="main">
      <BehindLabDoor>
        <FightLab />
      </BehindLabDoor>
    </main>
  );
}
