import { expect, it } from "vitest";
import { createStartingContenders } from "@/client/ui/fight-lab/contenders";
import { fighterFrames } from "@/client/ui/in-game/fighter-art/fighter-frames";
import { simulateFight } from "@/fight-simulation/simulate-fight";
import type {
  FightEvent,
  FighterPose,
  RecordedFighter,
  RecordedMoment,
} from "@/shared-types/game/fight-recording";
import { chooseFighterFrame } from "./choose-fighter-frame";
import { drawnContactDistances } from "./drawn-fighter";
import { readFighterAt } from "../../fight-arena/read-fight-at";
import { measureStepToContact } from "../../fight-arena/step-to-contact";

type PoseChange = [at: number, pose: FighterPose, details?: Partial<RecordedMoment>];

function recordFighter(...changes: PoseChange[]): RecordedFighter {
  return {
    id: "robert-id",
    name: "Robert",
    build: "ordinary",
    wasAssaulted: false,
    wasHurtInTraining: false,
    statuses: [],
    sweatFromTraining: 0,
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

it("keeps the arm or leg out well after the attack has arrived", () => {
  const punch = recordFighter([0, "punch-wind-up"], [100, "punching"], [200, "standing"]);
  expect(readFrames(punch, [99, 100, 199, 200, 499, 500])).toEqual([
    "fighting-stance",
    "punch",
    "punch",
    "punch",
    "punch",
    "guard",
  ]);
  const kick = recordFighter([0, "kick-wind-up"], [200, "kicking"], [450, "standing"]);
  expect(readFrames(kick, [199, 200, 849, 850])).toEqual([
    "fighting-stance",
    "kick",
    "kick",
    "guard",
  ]);
});

it("drops the arm at once when the fighter is hit back", () => {
  const punch = recordFighter([0, "punching"], [100, "standing"], [150, "taking-hit"]);
  // The blink of standing that starts every hit comes first.
  expect(readFrames(punch, [149, 150, 210])).toEqual(["punch", "guard", "hit"]);
});

it("doubles over after an attack that left hardly any energy, however hurt the fighter is", () => {
  const tired = { energy: 0.1, stamina: 0.3 };
  const punch = recordFighter([0, "punching"], [100, "standing", tired]);
  expect(readFrames(punch, [399, 400])).toEqual(["punch", "exhausted"]);
});

it.each([
  ["taking-hit", "hit"],
  ["blocking", "block"],
  ["dodging", "duck"],
] as const)("holds %s for as long as it lasts", (pose, frame) => {
  const fighter = recordFighter([0, pose], [1300, "standing"]);
  expect(readFrames(fighter, [60, 600, 1299, 1300])).toEqual([frame, frame, frame, "guard"]);
});

it("fits a flinch to the time it really lasted", () => {
  const quick = recordFighter([0, "flinching"], [200, "standing"]);
  const slow = recordFighter([0, "flinching"], [800, "standing"]);
  expect(readFrames(quick, [20, 190])).toEqual(["hit", "fighting-stance"]);
  expect(readFrames(slow, [80, 760])).toEqual(["hit", "fighting-stance"]);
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

it("throws one punch in three as an uppercut, for as long as it lasts", () => {
  const punches = [0, 10, 20, 30].map((at) =>
    recordFighter([at, "punching"], [at + 100, "standing"]),
  );
  expect(punches.map((punch) => readFrames(punch, [50])[0])).toEqual([
    "punch",
    "punch",
    "uppercut",
    "punch",
  ]);
  expect(readFrames(punches[2], [30, 100, 300])).toEqual(["uppercut", "uppercut", "uppercut"]);
});

it("walks by the ground covered, and backs away with the guard up", () => {
  const times = [0, 260, 510, 760];
  const forwards = readFrames(recordFighter([0, "walking"]), times);
  expect(forwards).toEqual(["walk-1", "walk-2", "walk-3", "walk-4"]);
  // Facing left while they are carried to the right.
  const backwards = readFrames(recordFighter([0, "walking", { facing: "left" }]), times);
  expect(backwards).toEqual(["walk-4", "walk-3", "walk-2", "walk-1"]);
  const backingAway = readFrames(recordFighter([0, "backing-away", { facing: "left" }]), times);
  expect(new Set(backingAway)).toEqual(new Set(["fighting-stance"]));
  // Pushing against the edge of the arena goes nowhere.
  expect(readFrames(recordFighter([0, "walking"]), [1500, 5000])).toEqual(["walk-1", "walk-1"]);
});

it("shows a mood only while nothing more important happens", () => {
  const rampaging = { mood: "rampaging" } as const;
  const rampage = recordFighter([0, "standing", rampaging], [1000, "punching", rampaging]);
  expect(readFrames(rampage, [100, 600, 1050])).toEqual(["rampage", "guard", "punch"]);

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

it("steps to where a blow meets its target", () => {
  function measureStep(
    distance: number,
    facing: "left" | "right",
    move: "punch" | "uppercut" = "punch",
  ) {
    const x = 60 + (facing === "right" ? -distance : distance);
    return measureStepToContact({ x, facing }, { x: 60 }, 100, drawnContactDistances[move]);
  }
  expect(measureStep(56.5, "right")).toBeCloseTo(10);
  expect(measureStep(56.5, "left")).toBeCloseTo(-10);
  expect(measureStep(40, "right")).toBeCloseTo(-6.5);
  expect(measureStep(500, "right")).toBeCloseTo(30);
  expect(measureStep(46.6, "right", "uppercut")).toBeCloseTo(10);
});

it("knows whom a blow meets from the moment the arm goes out, unless it was dodged", () => {
  const attacker = recordFighter([0, "punch-wind-up"], [130, "punching"], [260, "standing"]);
  function readContacts(kind: FightEvent["kind"]) {
    const event: FightEvent = { at: 260, kind, fighterId: "robert-id", otherFighterId: "seth" };
    return [129, 130, 260, 649, 650].map((at) => readFighterAt(attacker, at, [event]).contact);
  }
  const contact = { at: 260, struckId: "seth" };
  expect(readContacts("punch-landed")).toEqual([null, contact, contact, contact, null]);
  expect(readContacts("attack-blocked")).toEqual([null, contact, contact, contact, null]);
  expect(readContacts("attack-dodged")).toEqual([null, null, null, null, null]);
});

it("shows every blow of a real fight just before it lands", () => {
  const { recording } = simulateFight({
    seed: 1,
    entrants: createStartingContenders(),
    maximumSeconds: 60,
  });
  const landed = recording.events.filter(({ kind }) => /^(punch|kick)-landed$/.test(kind));
  expect(landed.length).toBeGreaterThan(0);
  for (const { at, kind, fighterId, otherFighterId } of landed) {
    const fighter = recording.fighters.find(({ id }) => id === fighterId)!;
    const attacker = readFighterAt(fighter, at - 1, recording.events);
    expect(chooseFighterFrame(attacker).replace("uppercut", "punch")).toBe(
      kind.replace("-landed", ""),
    );
    expect(attacker.contact).toEqual({ at, struckId: otherFighterId });
  }
});
