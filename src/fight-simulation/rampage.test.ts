import { expect, it } from "vitest";
import { createEntrant, createTestSetup } from "./fighters-for-tests";
import { simulateFight } from "./simulate-fight";

const aggressiveFighters = ["Ash", "Bo", "Cy", "Dee"].map((name) =>
  createEntrant(name, { aggression: 8 }),
);

it("has a fighter roar once they are free, and never later than their rampage", () => {
  let roars = 0;
  for (let seed = 1; seed <= 20; seed += 1) {
    const { recording } = simulateFight(createTestSetup(aggressiveFighters, seed));
    for (const { moments } of recording.fighters) {
      for (const { pose, mood } of moments) {
        if (pose !== "roaring") continue;
        expect(mood).toBe("rampaging");
        roars += 1;
      }
    }
  }
  expect(roars).toBeGreaterThan(20);
});
