import { expect, it } from "vitest";
import { chooseBodyForStats, readPhysiqueStep } from "./fighter-physique";

it("gives a fighter a body that suits their strength and fitness", () => {
  expect(chooseBodyForStats({ strength: 5, fitness: 5 })).toBe("strength-3-fitness-3");
  expect(chooseBodyForStats({ strength: 10, fitness: 0 })).toBe("strength-5-fitness-1");
  expect(chooseBodyForStats({ strength: 1, fitness: 4 })).toBe("strength-1-fitness-3");
});

it("goes up a step of five at 2, 4, 6 and 8", () => {
  expect([0, 2, 4, 6, 8, 12].map(readPhysiqueStep)).toEqual([1, 2, 3, 4, 5, 5]);
});
