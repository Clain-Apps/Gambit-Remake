import type { Metadata } from "next";
import { ManagerOptionsLab } from "@/client/ui/manager-options-lab/manager-options-lab";

export const metadata: Metadata = {
  title: "Manager options lab",
  description: "Put the manager options phase in any state, and try it.",
  robots: { index: false },
};

// A tool for developing the game. The dev dashboard links here.
export default function ManagerOptionsLabPage() {
  return (
    <main id="main">
      <ManagerOptionsLab />
    </main>
  );
}
