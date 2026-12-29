import { expect, it } from "vitest";
import type { FighterPose, RecordedFighter } from "@/shared-types/game/fight-recording";
import { readBodyMotion } from "./read-body-motion";
import { readFighterAt } from "../../fight-arena/read-fight-at";

function moveFighter(pose: FighterPose, distance: number, facing: "left" | "right" = "right") {
  const fighter: RecordedFighter = {
    id: "robert-id",
    name: "Robert",
    build: "ordinary",
    wasAssaulted: false,
    wasHurtInTraining: false,
    statuses: [],
    sweatFromTraining: 0,
    isOvertrained: false,
    moments: [{ at: 0, pose, facing, mood: "normal", stamina: 1, energy: 1, spirit: 3 }],
    path: [
      [0, 0, 0],
      [1000, distance, 0],
    ],
  };
  return readFighterAt(fighter, 500);
}

it("leans further into it the faster somebody moves", () => {
  const { lean: walkingLean } = readBodyMotion(moveFighter("walking", 50));
  const { lean: runningLean } = readBodyMotion(moveFighter("running", 110));
  expect(walkingLean).toBeGreaterThan(0);
  expect(runningLean).toBeGreaterThan(walkingLean + 4);
});

it("leans away from where they look when they go backwards", () => {
  expect(readBodyMotion(moveFighter("backing-away", -50)).lean).toBeLessThan(0);
  expect(readBodyMotion(moveFighter("walking", 50, "left")).lean).toBeLessThan(0);
});
