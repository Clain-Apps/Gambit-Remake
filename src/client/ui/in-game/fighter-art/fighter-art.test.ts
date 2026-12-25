import { existsSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { fighterPortraits } from "@/shared-types/game/portrait";
import { readTemper } from "./fighter-face";
import { findFighterPortrait } from "./find-fighter-portrait";
import { describeMissingArt, listPaintedPoses } from "./painted-poses";

it("has every painted pose and the face of every physique", () => {
  const missing = fighterPortraits
    .flatMap((portrait) =>
      [...listPaintedPoses(portrait), "face-neutral"].map((name) =>
        path.join(portrait, `${name}.webp`),
      ),
    )
    .filter((file) => !existsSync(path.join(import.meta.dirname, file)));
  expect(missing).toEqual([]);
});

it("says which art is missing, and nothing about art that is there", () => {
  expect(describeMissingArt("fighter-thin-and-soft", "walk-2")).toBe("No art yet: walking");
  expect(describeMissingArt("fighter-average", "lying-down")).toBe("No art yet: knocked out");
  expect(describeMissingArt("fighter-average", "guard")).toBeNull();
  expect(describeMissingArt("fighter-average", "walk-2")).toBeNull();
});

it("keeps the portrait that was dealt, and otherwise always finds the same one", () => {
  for (const portrait of fighterPortraits) {
    expect(findFighterPortrait("any-id", portrait)).toBe(portrait);
  }
  const found = findFighterPortrait("contender-0", null);
  expect(fighterPortraits).toContain(found);
  expect(findFighterPortrait("contender-0", "lawyer")).toBe(found);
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
});
