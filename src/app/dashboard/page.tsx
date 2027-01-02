import type { Metadata } from "next";
import { BehindLabDoor } from "@/app/behind-lab-door";
import { DevDashboard } from "@/client/ui/dev-dashboard/dev-dashboard";

export const metadata: Metadata = {
  title: "Dev dashboard",
  description: "The way to the tools for developing the game.",
  robots: { index: false },
};

// The Dev button on the landing page leads here.
export default function DashboardPage() {
  return (
    <main id="main">
      <BehindLabDoor>
        <DevDashboard />
      </BehindLabDoor>
    </main>
  );
}
