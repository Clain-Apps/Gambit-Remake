import { expect, it } from "vitest";
import { createStartingContenders } from "@/client/ui/fight-lab/contenders";
import { fighterFrames } from "@/client/ui/in-game/fighter-art/fighter-frames";
import { simulateFight } from "@/fight-simulation/simulate-fight";
import type {
  FighterPose,
  RecordedFighter,
  RecordedMoment,
} from "@/shared-types/game/fight-recording";
import { chooseFighterFrame } from "./choose-fighter-frame";
import { readFighterAt } from "./read-fight-at";

type PoseChange = [at: number, pose: FighterPose, details?: Partial<RecordedMoment>];

function recordFighter(...changes: PoseChange[]): RecordedFighter {
  return {
    id: "robert-id",
    name: "Robert",
    build: "ordinary",
    moments: changes.map(([at, pose, details]) => ({
      at,
      pose,
      facing: "right",
      mood: "normal",
      stamina: 1,
      energy: 1,
      spirit: 3,
      ...details,
    })),
    path: [
      [0, 0, 0],
      [1000, 48, 0],
    ],
  };
}

function readFrames(fighter: RecordedFighter, times: number[]) {
  return times.map((milliseconds) => chooseFighterFrame(readFighterAt(fighter, milliseconds)));
}

it("holds an attack out until it lands, and brings it back only if there is time", () => {
  const landed = recordFighter([0, "punch-wind-up"], [130, "punching"], [560, "standing"]);
  expect(readFrames(landed, [50, 130, 260, 400, 520])).toEqual([
    "punch-wind-up",
    "punch",
    "punch",
    "punch-wind-up",
    "guard",
  ]);
  const missed = recordFighter([0, "kick-wind-up"], [250, "kicking"], [450, "off-balance"]);
  expect(readFrames(missed, [449, 451, 700])).toEqual(["kick", "kick", "lean-back"]);
});

it("fits a reaction to the time it really lasted", () => {
  const quick = recordFighter([0, "dodging"], [200, "defending"]);
  const slow = recordFighter([0, "dodging"], [800, "defending"]);
  const expected = ["lean-back", "duck", "fighting-stance"];
  expect(readFrames(quick, [20, 120, 190])).toEqual(expected);
  expect(readFrames(slow, [80, 480, 760])).toEqual(expected);
});

it("does not start a pose again when only spirit changed", () => {
  const fighter = recordFighter([0, "knocked-out"], [400, "knocked-out", { spirit: 0 }]);
  expect(readFrames(fighter, [399, 401, 600, 9000])).toEqual([
    "fall-back",
    "fall-back",
    "lying-down",
    "lying-down",
  ]);
});

it("walks by the ground covered, and backwards when backing away", () => {
  const times = [0, 260, 510, 760];
  const forwards = readFrames(recordFighter([0, "walking"]), times);
  expect(forwards).toEqual(["walk-1", "walk-2", "walk-3", "walk-4"]);
  const backwards = readFrames(recordFighter([0, "backing-away"]), times);
  expect(backwards).toEqual(["walk-4", "walk-3", "walk-2", "walk-1"]);
  // Pushing against the edge of the arena goes nowhere.
  expect(readFrames(recordFighter([0, "walking"]), [1500, 5000])).toEqual(["walk-1", "walk-1"]);
});

it("shows a mood only while nothing more important happens", () => {
  const rampaging = { mood: "rampaging" } as const;
  const rampage = recordFighter([0, "standing", rampaging], [1000, "punching", rampaging]);
  expect(readFrames(rampage, [100, 600, 1050])).toEqual(["rampage", "punch-wind-up", "punch"]);

  const hallucinating = { mood: "hallucinating" } as const;
  const visions = recordFighter(
    [0, "standing", hallucinating],
    [600, "knocked-out", hallucinating],
  );
  expect(readFrames(visions, [300, 5000])).toEqual(["hold-head", "lying-down"]);
});

it("looks worse when resting with hardly any energy left", () => {
  expect(readFrames(recordFighter([0, "recovering"]), [100])).toEqual(["hands-on-knees"]);
  expect(readFrames(recordFighter([0, "recovering", { energy: 0.1 }]), [100])).toEqual([
    "exhausted",
  ]);
});

it("shows how hurt or tired somebody is while they stand or rest", () => {
  const hurt = recordFighter([0, "standing", { stamina: 0.3 }]);
  expect(readFrames(hurt, [100, 900, 1400])).toEqual(["hurt-ribs", "guard", "hold-ribs"]);
  const resting = recordFighter([0, "recovering", { stamina: 0.3, energy: 0.1 }]);
  expect(readFrames(resting, [100, 1100])).toEqual(["hurt-ribs", "hands-on-knees"]);
  const tired = recordFighter([0, "standing", { energy: 0.1 }]);
  expect(readFrames(tired, [100, 1000])).toEqual(["exhausted", "raise-guard"]);
});

it("has a frame for every moment of a real fight, whichever way it is wound", () => {
  const { recording } = simulateFight({
    seed: 1,
    entrants: createStartingContenders(),
    maximumSeconds: 120,
  });
  const times = Array.from({ length: recording.durationMilliseconds / 250 }, (_, n) => n * 250);
  for (const fighter of recording.fighters) {
    const frames = readFrames(fighter, times);
    expect(frames.filter((frame) => !fighterFrames.includes(frame))).toEqual([]);
    expect(readFrames(fighter, times.toReversed()).reverse()).toEqual(frames);
  }
});
