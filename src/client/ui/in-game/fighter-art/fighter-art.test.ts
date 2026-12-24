import { existsSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { anyBodyPortraits, fighterPortraits, oneBodyPortraits } from "@/shared-types/game/portrait";
import { readTemper } from "./fighter-face";
import { fighterFrames, measureFrame } from "./fighter-frames";
import { fighterTempers } from "./fighter-pictures";
import { findFighterPortrait } from "./find-fighter-portrait";
import { chooseHeadExpression } from "./jointed-fighter/choose-head-expression";
import { headExpressions } from "./jointed-fighter/jointed-fighter-pictures";
import { layOutJointedFighter } from "./jointed-fighter/lay-out-jointed-fighter";

const steps = [0, 1, 2, 3, 4];

it("has every body and face of every man painted with one body", () => {
  const names = [...fighterFrames, ...fighterTempers.map((temper) => `face-${temper}`)];
  const missing = oneBodyPortraits
    .flatMap((portrait) => names.map((name) => path.join(portrait, `${name}.webp`)))
    .filter((file) => !existsSync(path.join(import.meta.dirname, file)));
  expect(missing).toEqual([]);
});

it("has every head, and a body for every physique to put it on", () => {
  const heads = anyBodyPortraits.flatMap((portrait) =>
    headExpressions.map((expression) => path.join(portrait, `head-${expression}.webp`)),
  );
  const bodies = steps.flatMap((size) =>
    steps.map((tone) => `jointed-fighter/bodies/size-${size + 1}-tone-${tone + 1}.webp`),
  );
  const missing = [...heads, ...bodies].filter(
    (file) => !existsSync(path.join(import.meta.dirname, file)),
  );
  expect(missing).toEqual([]);
});

it("stands every body on the floor in every frame, at one height, with blows that reach equally far", () => {
  for (const size of steps) {
    for (const tone of steps) {
      for (const frame of fighterFrames) {
        const { bounds } = layOutJointedFighter({ size, tone }, frame, 242);
        expect(bounds.top + bounds.height).toBeCloseTo(0);
        expect(bounds.height).toBeGreaterThan(0.2);
        expect(bounds.height).toBeLessThan(1.35);
      }
      const standing = layOutJointedFighter({ size, tone }, "stand-tall", 242);
      expect(standing.bounds.height).toBeGreaterThan(0.95);
      expect(standing.bounds.height).toBeLessThan(1.03);
      const punch = layOutJointedFighter({ size, tone }, "punch", 242);
      expect(punch.bounds.left + punch.bounds.width).toBeCloseTo(0.48);
    }
  }
});

it("shows spirit in the face, except during a blow or a rampage", () => {
  expect([-1, 0, 2.4, 5, 9].map((spirit) => chooseHeadExpression("guard", spirit, false))).toEqual([
    "spirit-0",
    "spirit-0",
    "spirit-2",
    "spirit-5",
    "spirit-5",
  ]);
  expect(chooseHeadExpression("guard", 5, true)).toBe("rampaging");
  expect(chooseHeadExpression("hit", 5, true)).toBe("flinching");
});

it("keeps the portrait that was dealt, and otherwise always finds the same one", () => {
  for (const portrait of fighterPortraits) {
    expect(findFighterPortrait("any-id", portrait)).toBe(portrait);
  }
  // These may never change, or fighters would change bodies.
  const found = [0, 1, 2, 3, 4].map((number) => findFighterPortrait(`contender-${number}`, null));
  expect(found).toEqual([
    "fighter-copper",
    "fighter-violet",
    "fighter-teal",
    "fighter-topknot",
    "fighter-curls",
  ]);
  expect(findFighterPortrait("contender-0", "lawyer")).toBe(found[0]);
});

it("shows more spirit as a braver face", () => {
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
});

it("draws somebody lying down as long as they are tall, and a crouch lower than standing", () => {
  const sizes = {
    "lying-down": { width: 300, height: 100 },
    duck: { width: 150, height: 210 },
    "fighting-stance": { width: 140, height: 280 },
    disoriented: { width: 150, height: 250 },
    exhausted: { width: 150, height: 225 },
  };
  function readSize(frame: string): { width: number; height: number } {
    return sizes[frame as keyof typeof sizes];
  }
  expect(measureFrame("lying-down", readSize).width).toBeCloseTo(1.06);
  expect(measureFrame("duck", readSize)).toMatchObject({ height: 0.75 });
  expect(measureFrame("fighting-stance", readSize)).toMatchObject({ height: 1, width: 0.5 });
  // Painted larger than the rest, and so drawn smaller.
  expect(measureFrame("exhausted", readSize).height).toBeCloseTo(0.765);
});
