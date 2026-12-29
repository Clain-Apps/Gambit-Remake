import { expect, it } from "vitest";
import { placeNames } from "./place-names";
import { readFighterAt } from "./read-fight-at";

function standAt(name: string, x: number, y: number) {
  return readFighterAt(
    {
      id: name,
      name,
      build: "ordinary",
      wasAssaulted: false,
      wasHurtInTraining: false,
      statuses: [],
      sweatFromTraining: 0,
      isOvertrained: false,
      moments: [
        {
          at: 0,
          pose: "standing",
          facing: "right",
          mood: "normal",
          stamina: 1,
          energy: 1,
          spirit: 3,
        },
      ],
      path: [[0, x, y]],
    },
    0,
  );
}

it("moves two names apart when their fighters stand close together", () => {
  const [left, right] = placeNames([standAt("Martin", 130, 50), standAt("Drew", 100, 50)], 14);
  expect(left.fighterAtTime.fighter.name).toBe("Drew");
  // Half of each name, and the space between them.
  expect(right.x - left.x).toBeCloseTo((5 * 0.56 + 0.6) * 14);
  expect((left.x + right.x) / 2).toBeCloseTo(115);
});

it("leaves names alone that are not in each other's way", () => {
  const apart = placeNames([standAt("Drew", 100, 50), standAt("Martin", 300, 50)], 14);
  expect(apart.map(({ x }) => x)).toEqual([100, 300]);
  const onSeparateLines = placeNames([standAt("Drew", 100, 50), standAt("Martin", 110, 90)], 14);
  expect(onSeparateLines.map(({ x }) => x)).toEqual([100, 110]);
});
