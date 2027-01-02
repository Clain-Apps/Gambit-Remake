import type { Metadata } from "next";
import { BehindLabDoor } from "@/app/behind-lab-door";
import { NewsLab } from "@/client/ui/news-lab/news-lab";

export const metadata: Metadata = {
  title: "News lab",
  description: "Read any pre-fight news without playing up to it.",
  robots: { index: false },
};

// A tool for developing the game. The dev dashboard links here.
export default function NewsLabPage() {
  return (
    <main id="main">
      <BehindLabDoor>
        <NewsLab />
      </BehindLabDoor>
    </main>
  );
}
