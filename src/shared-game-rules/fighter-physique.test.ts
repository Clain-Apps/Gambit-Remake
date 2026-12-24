import { expect, it } from "vitest";
import {
  chooseFighterLook,
  choosePortraitForStats,
  readPhysique,
  readPhysiqueStep,
} from "./fighter-physique";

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

it("reads the size from strength and the tone from fitness, two points to a step", () => {
  const sizes = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map(
    (strength) => readPhysique({ strength, fitness: 0 }).size,
  );
  expect(sizes).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4]);
  expect(readPhysique({ strength: 0, fitness: 7 })).toEqual({ size: 0, tone: 3 });
});

it("gives a head another body when stats change, and anybody else another portrait", () => {
  const strong = { strength: 10, fitness: 0 };
  expect(chooseFighterLook("fighter-rook", strong)).toEqual({
    portrait: "fighter-rook",
    physique: { size: 4, tone: 0 },
  });
  expect(chooseFighterLook("fighter-teal", strong).portrait).toBe("fighter-copper");
});
