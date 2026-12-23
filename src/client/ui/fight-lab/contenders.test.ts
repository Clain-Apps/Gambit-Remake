import { expect, it } from "vitest";
import { choosePortraitForStats } from "./contenders";

it("gives contenders a body that suits their strength and fitness", () => {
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
