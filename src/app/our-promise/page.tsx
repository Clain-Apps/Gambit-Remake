import type { Metadata } from "next";
import { OurPromise } from "@/client/ui/our-promise/our-promise";

export const metadata: Metadata = {
  title: "Our promise to players",
  description: "What Gambit keeps about you, why, and how to have it deleted.",
};

export default function OurPromisePage() {
  return (
    <main id="main">
      <OurPromise />
    </main>
  );
}
