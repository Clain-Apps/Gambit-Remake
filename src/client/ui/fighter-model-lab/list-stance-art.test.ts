import { expect, it } from "vitest";
import { countStanceArt, createLabLook, hasStanceArt, stances } from "./list-stance-art";

it("counts a stand-in picture as no art", () => {
  const look = createLabLook("layered", "strength-3-fitness-3");
  expect(hasStanceArt(look, "punching")).toBe(true);
  expect(hasStanceArt(look, "walking")).toBe(false);
});

it("counts a pose painted for another body as no art", () => {
  expect(hasStanceArt(createLabLook("layered", "strength-1-fitness-1"), "punching")).toBe(false);
});

it("adds up every physique asked about", () => {
  const bodies = ["strength-1-fitness-1", "strength-5-fitness-5"] as const;
  expect(countStanceArt("blender-model", [...bodies])).toBe(stances.length * 2);
});
