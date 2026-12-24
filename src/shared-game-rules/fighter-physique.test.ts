import { expect, it } from "vitest";
import { choosePortraitForStats, readPhysiqueStep } from "./fighter-physique";

it("gives a fighter a body that suits their strength and fitness", () => {
  const bodies = [
    [5, 5],
    [10, 5],
    [10, 10],
    [10, 0],
    [5, 10],
    [0, 5],
    [0, 0],
    [3, 3],
  ].map(([strength, fitness]) => choosePortraitForStats({ strength, fitness }));
  expect(bodies).toEqual([
    "fighter-curls",
    "fighter-violet",
    "fighter-violet",
    "fighter-copper",
    "fighter-topknot",
    "fighter-topknot",
    "fighter-teal",
    "fighter-ash",
  ]);
});

it("gives new fighters, with 1 to 4 in both stats, five different bodies, none of them most of the time", () => {
  const startingStats = [1, 2, 3, 4];
  const bodies = startingStats.flatMap((strength) =>
    startingStats.map((fitness) => choosePortraitForStats({ strength, fitness })),
  );
  const timesSeen = Object.groupBy(bodies, (body) => body);
  expect(Object.keys(timesSeen)).toHaveLength(5);
  for (const sameBodies of Object.values(timesSeen)) {
    expect(sameBodies.length).toBeLessThan(bodies.length / 2);
  }
});

it("puts a stat of 5 in the middle of five steps, and 10 at the top", () => {
  expect([0, 2, 5, 8, 10, 12].map(readPhysiqueStep)).toEqual([0, 1, 2, 3, 4, 4]);
});
