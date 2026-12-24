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
  ].map(([strength, fitness]) => choosePortraitForStats({ strength, fitness }));
  expect(bodies).toEqual([
    "fighter-curls",
    "fighter-violet",
    "fighter-violet",
    "fighter-copper",
    "fighter-topknot",
    "fighter-teal",
  ]);
});

it("puts a stat of 5 in the middle of five steps, and 10 at the top", () => {
  expect([0, 2, 5, 8, 10, 12].map(readPhysiqueStep)).toEqual([0, 1, 2, 3, 4, 4]);
});

it("gives nobody the body of Ash, who is only an experiment in the labs", () => {
  const stats = Array.from({ length: 13 }, (_, stat) => stat);
  const bodies = stats.flatMap((strength) =>
    stats.map((fitness) => choosePortraitForStats({ strength, fitness })),
  );
  expect(bodies).not.toContain("fighter-ash");
});
