import { expect, it } from "vitest";
import type { RecordedFighter, RecordedMoment } from "@/shared-types/game/fight-recording";
import { readFighterAt, readPositionAt } from "./read-fight-at";

function createMoment(at: number, pose: RecordedMoment["pose"], stamina = 1): RecordedMoment {
  return { at, pose, facing: "right", mood: "normal", stamina, energy: 1, spirit: 3 };
}

const fighter: RecordedFighter = {
  id: "robert-id",
  name: "Robert",
  build: "ordinary",
  wasAssaulted: false,
  wasHurtInTraining: false,
  statuses: [],
  sweatFromTraining: 0,
  isOvertrained: false,
  moments: [
    createMoment(0, "standing"),
    createMoment(1000, "taking-hit", 0.6),
    createMoment(1200, "taking-hit", 0.4),
  ],
  path: [
    [0, 100, 50],
    [1000, 100, 50],
    [2000, 200, 70],
  ],
};

it("moves a fighter evenly between two recorded points, and not before or after", () => {
  expect(readPositionAt(fighter, -3000)).toEqual({ x: 100, y: 50 });
  expect(readPositionAt(fighter, 900)).toEqual({ x: 100, y: 50 });
  expect(readPositionAt(fighter, 1500)).toEqual({ x: 150, y: 60 });
  expect(readPositionAt(fighter, 9000)).toEqual({ x: 200, y: 70 });
});

it("shows the countdown as the start of the fight", () => {
  expect(readFighterAt(fighter, -3000)).toMatchObject({ pose: "standing", millisecondsInPose: 0 });
});

it("knows how long a pose has been held, even when something else changed", () => {
  expect(readFighterAt(fighter, 1300)).toMatchObject({
    pose: "taking-hit",
    previousPose: "standing",
    millisecondsInPose: 300,
    stamina: 0.4,
  });
});

it("starts taking a hit again when another blow lands before they have recovered", () => {
  const blows = [1000, 1200].map((at) => ({
    at,
    kind: "punch-landed" as const,
    fighterId: "gus-id",
    otherFighterId: fighter.id,
  }));
  expect(readFighterAt(fighter, 1230, blows)).toMatchObject({
    pose: "taking-hit",
    previousPose: "standing",
    millisecondsInPose: 30,
  });
});

it("shows an injury only from the moment it happens in the fight", () => {
  const injury = {
    at: 1000,
    kind: "injured" as const,
    fighterId: fighter.id,
    otherFighterId: "kicker-id",
  };
  expect(readFighterAt(fighter, 900, [injury])).toMatchObject({
    isHurtInFight: false,
    statuses: [],
  });
  expect(readFighterAt(fighter, 1100, [injury])).toMatchObject({
    isHurtInFight: true,
    statuses: ["injured"],
  });
});
