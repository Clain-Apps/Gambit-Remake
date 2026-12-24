import { existsSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { fighterPortraits } from "@/shared-types/game/portrait";
import { readTemper } from "./fighter-face";
import { fighterFrames, measureFrame } from "./fighter-frames";
import { fighterTempers } from "./fighter-pictures";
import { findFighterPortrait } from "./find-fighter-portrait";

it("has every body and face of every fighter", () => {
  const names = [...fighterFrames, ...fighterTempers.map((temper) => `face-${temper}`)];
  const missing = fighterPortraits
    .flatMap((portrait) => names.map((name) => path.join(portrait, `${name}.webp`)))
    .filter((file) => !existsSync(path.join(import.meta.dirname, file)));
  expect(missing).toEqual([]);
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
