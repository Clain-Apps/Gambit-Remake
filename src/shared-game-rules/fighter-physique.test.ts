import { expect, it } from "vitest";
import { chooseBodyForStats, readPhysiqueStep } from "./fighter-physique";

it("gives a fighter a body that suits their strength and fitness", () => {
  expect(chooseBodyForStats({ strength: 5, fitness: 5 })).toBe("strength-3-fitness-3");
  expect(chooseBodyForStats({ strength: 10, fitness: 0 })).toBe("strength-5-fitness-1");
  expect(chooseBodyForStats({ strength: 1, fitness: 4 })).toBe("strength-1-fitness-3");
});

it("puts a stat of 5 in the middle of five steps, and 9 at the top", () => {
  expect([0, 2, 5, 8, 9, 12].map(readPhysiqueStep)).toEqual([1, 2, 3, 4, 5, 5]);
});
