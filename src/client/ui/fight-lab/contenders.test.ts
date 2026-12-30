import { expect, it } from "vitest";
import { createContender, createStartingContenders, lookOfContender } from "./contenders";

it("starts everybody as a different fighter of the latest models", () => {
  const looks = createStartingContenders().map(lookOfContender);
  expect(looks.every(({ generation }) => generation === "blender-model")).toBe(true);
  expect(new Set(looks.map(({ character }) => character)).size).toBe(looks.length);
});

it("draws a contender with whichever model was chosen", () => {
  const contender = createContender(0);
  expect(lookOfContender({ ...contender, model: "andre" })).toMatchObject({
    generation: "blender-model",
    character: "andre",
  });
  expect(lookOfContender({ ...contender, model: "bald-man" }).generation).toBe("bald-man");
});
