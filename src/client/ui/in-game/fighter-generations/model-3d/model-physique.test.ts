import { expect, it } from "vitest";
import { chooseBodyForStats } from "@/shared-game-rules/fighter-physique";
import { readModelPhysique } from "./model-physique";

it.each([
  [0, 1],
  [3, 1],
  [4, 3],
  [7, 3],
  [8, 5],
  [10, 5],
])("shapes a 3D fighter with a stat of %i as physique %i", (stat, physique) => {
  const body = chooseBodyForStats({ strength: stat, fitness: stat });

  expect(readModelPhysique(body)).toEqual({ strength: physique, fitness: physique });
});
