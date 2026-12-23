import type { Metadata } from "next";
import { FightLab } from "@/client/ui/fight-lab/fight-lab";

export const metadata: Metadata = {
  title: "Fight lab",
  description: "Set up any fight, watch it, and see what each fighter was thinking.",
  robots: { index: false },
};

// A tool for developing the game. Nothing in the game links here.
export default function FightLabPage() {
  return (
    <main id="main">
      <FightLab />
    </main>
  );
}
