import { expect, it } from "vitest";
import { describeMissingMomentArt } from "./describe-missing-moment-art";
import type { FighterAtTime } from "./read-fight-at";

function describe(pose: FighterAtTime["pose"], lastHit: FighterAtTime["lastHit"]) {
  return describeMissingMomentArt({ pose, lastHit } as FighterAtTime);
}

it("marks a stun, and taking a hit from a kick or from behind", () => {
  expect(describe("stunned", null)).toBe("No art yet: stunned");
  expect(describe("taking-hit", { kind: "kick", isFromBehind: false })).toBe(
    "No art yet: hit by a kick",
  );
  expect(describe("taking-hit", { kind: "punch", isFromBehind: true })).toBe(
    "No art yet: hit from behind",
  );
});

it("leaves a punch taken from the front unmarked, and every other moment", () => {
  expect(describe("taking-hit", { kind: "punch", isFromBehind: false })).toBeNull();
  expect(describe("standing", { kind: "kick", isFromBehind: true })).toBeNull();
});
