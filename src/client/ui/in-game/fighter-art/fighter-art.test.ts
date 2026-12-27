import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { chooseBodyForStats } from "@/shared-game-rules/fighter-physique";
import {
  fighterFaces,
  hairstyles,
  handWraps,
  shortsStyles,
  type FighterLook,
} from "@/shared-types/game/fighter-look";
import { chooseTemperExpression, fighterExpressions, readTemper } from "./fighter-expressions";
import { fighterFrames } from "./fighter-frames";
import { fighterPictures } from "./fighter-pictures";
import { findFighterLook } from "./find-fighter-look";
import { poseMeasurements } from "./painted-poses";
import { freshCondition, listPicturesInFight, pictureFighter } from "./picture-fighter";

const plainLook: FighterLook = {
  generation: "layered",
  body: "strength-3-fitness-3",
  face: "young",
  hair: "shaved",
  shorts: "fitted",
  wraps: "none",
};

const stats = [1, 3, 5, 8, 10];
const allLooks = stats.flatMap((strength) =>
  stats.flatMap((fitness) =>
    fighterFaces.flatMap((face) =>
      hairstyles.flatMap((hair) =>
        shortsStyles.flatMap((shorts) =>
          handWraps.map((wraps): FighterLook => {
            const body = chooseBodyForStats({ strength, fitness });
            return { generation: "layered", body, face, hair, shorts, wraps };
          }),
        ),
      ),
    ),
  ),
);

function nameLayers(...parameters: Parameters<typeof pictureFighter>): string[] {
  return pictureFighter(...parameters).layers.map(({ name }) => name);
}

it("has a file for every picture, and uses every one", () => {
  const missing = [...fighterPictures.keys()].filter(
    (name) => !existsSync(path.join(import.meta.dirname, `${name}.webp`)),
  );
  expect(missing).toEqual([]);
  const used = new Set(
    allLooks.flatMap((look) => listPicturesInFight(look).map(({ name }) => name)),
  );
  expect([...used].toSorted()).toEqual([...fighterPictures.keys()].toSorted());
});

it("has every piece of every look", () => {
  for (const look of allLooks) {
    for (const expression of fighterExpressions) {
      const condition = { expression, sweat: 1, isBruised: true, wasAssaulted: true };
      const pieces =
        5 +
        (look.shorts === "fitted" ? 0 : 1) +
        (look.wraps === "none" ? 0 : 1) +
        (look.hair === "shaved" ? 0 : 1);
      const layers = nameLayers(look, "guard", condition);
      expect(layers.filter((name) => name !== "hands/near-hand")).toHaveLength(pieces);
    }
    for (const frame of fighterFrames) expect(nameLayers(look, frame)).not.toEqual([]);
  }
});

describe("missing art", () => {
  it("is named, and nothing is said about art that is there", () => {
    expect(pictureFighter(plainLook, "walk-2").missingArt).toBe("No art yet: walking");
    expect(pictureFighter(plainLook, "lying-down").missingArt).toBe("No art yet: knocked out");
    expect(pictureFighter(plainLook, "guard").missingArt).toBeNull();
    expect(pictureFighter(plainLook, "kick").missingArt).toBeNull();
  });

  it("includes the pieces of a look that a pose cannot show", () => {
    const dressed: FighterLook = { ...plainLook, shorts: "cargo", wraps: "black" };
    expect(pictureFighter(dressed, "guard").missingArt).toBeNull();
    expect(pictureFighter(dressed, "kick").missingArt).toBe(
      "No art yet: shorts, wraps in this pose",
    );
    const veteran: FighterLook = { ...plainLook, face: "veteran", body: "strength-1-fitness-1" };
    expect(pictureFighter(veteran, "kick").missingArt).toContain("body, face");
    expect(pictureFighter(veteran, "hit").missingArt).not.toContain("face");
    const hurt = { ...freshCondition, sweat: 0.5, isBruised: true };
    expect(pictureFighter(plainLook, "kick", hurt).missingArt).toContain("sweat, injuries");
  });
});

it("shows sweat, bruises and an assault under the shorts", () => {
  const look: FighterLook = { ...plainLook, shorts: "sports" };
  const condition = { ...freshCondition, sweat: 0.5, isBruised: true, wasAssaulted: true };
  expect(nameLayers(look, "guard", condition)).toEqual([
    "bodies/strength-3-fitness-3",
    "marks/sweat",
    "marks/bruises",
    "marks/assault",
    "shorts/sports-ordinary",
    "hands/near-hand",
    "heads/young-neutral",
  ]);
  expect(pictureFighter(look, "guard", condition).layers[1].opacity).toBe(0.5);
});

it("measures every pose as large as its picture", () => {
  for (const [pose, { box }] of Object.entries(poseMeasurements)) {
    if (pose === "standing") continue;
    const { place } = fighterPictures.get(`poses/${pose}-young-shaved`)!;
    expect(Math.abs(place.y - box.y), pose).toBeLessThan(5);
    expect(Math.abs(place.height - box.height), pose).toBeLessThan(5);
  }
});

it("keeps the look that was dealt, and otherwise always finds the same one", () => {
  expect(findFighterLook("any-id", plainLook)).toBe(plainLook);
  expect(findFighterLook("contender-0", null)).toEqual(findFighterLook("contender-0", undefined));
});

it("reads more spirit as a braver temper", () => {
  expect([-1, 0, 1, 2, 3, 4, 5, 9].map(readTemper)).toEqual([
    "scared",
    "scared",
    "worried",
    "neutral",
    "neutral",
    "confident",
    "amped",
    "amped",
  ]);
  expect(chooseTemperExpression(4)).toEqual({ expression: "focus" });
});
