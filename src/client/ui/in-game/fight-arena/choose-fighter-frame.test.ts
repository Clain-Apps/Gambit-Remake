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
import { readFighterAt } from "./read-fight-at";
import { measureStepToContact } from "./step-to-contact";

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

function recordEvent(at: number, kind: FightEvent["kind"], isOnRobert = false): FightEvent {
  const [fighterId, otherFighterId] = isOnRobert ? ["seth", "robert-id"] : ["robert-id", "seth"];
  return { at, kind, fighterId, otherFighterId };
}

function readAshFrames(fighter: RecordedFighter, events: FightEvent[], times: number[]) {
  return times.map((milliseconds) =>
    chooseFighterFrame(readFighterAt(fighter, milliseconds, events), "fighter-ash"),
  );
}

it("keeps Ash in his guard until his blow arrives, and straight afterwards", () => {
  const landed = recordFighter([0, "punch-wind-up"], [130, "punching"], [560, "standing"]);
  const punches = [recordEvent(50, "punch-landed"), recordEvent(260, "punch-landed")];
  expect(readAshFrames(landed, punches, [100, 200, 259, 260, 499, 500, 600, 1100])).toEqual([
    "guard",
    "guard",
    "guard",
    "punch",
    "punch",
    "guard",
    "guard",
    "guard",
  ]);
  const missed = recordFighter([0, "kick-wind-up"], [250, "kicking"], [450, "off-balance"]);
  expect(readAshFrames(missed, [], [449, 450, 829, 830])).toEqual([
    "guard",
    "kick",
    "kick",
    "guard",
  ]);
});

it("makes Ash recoil again from every hit, and fall fast", () => {
  const hits = [recordEvent(0, "punch-landed", true), recordEvent(300, "kick-landed", true)];
  const hurt = recordFighter([0, "taking-hit"]);
  expect(readAshFrames(hurt, hits, [0, 239, 240, 299, 300, 540, 680])).toEqual([
    "hit",
    "hit",
    "lean-back",
    "lean-back",
    "hit",
    "lean-back",
    "guard",
  ]);
  expect(readAshFrames(recordFighter([0, "knocked-out"]), hits, [0, 145, 228, 315, 9000])).toEqual([
    "hit",
    "fall-to-knees",
    "fall-back",
    "lying-down",
    "lying-down",
  ]);
});

it("steps to where a blow meets its target, but not after a dodge", () => {
  const attacker = recordFighter([0, "punching"]);
  const target = { ...readFighterAt({ ...attacker, id: "seth" }, 0), x: 60 };
  function measureStep(kind: FightEvent["kind"], distance: number, facing: "left" | "right") {
    const standing = { ...readFighterAt(attacker, 100, [recordEvent(100, kind)]), facing };
    const x = target.x + (facing === "right" ? -distance : distance);
    return measureStepToContact({ ...standing, x }, [target], 100);
  }
  expect(measureStep("punch-landed", 56.5, "right")).toBeCloseTo(10);
  expect(measureStep("attack-blocked", 56.5, "left")).toBeCloseTo(-10);
  expect(measureStep("punch-landed", 40, "right")).toBeCloseTo(-6.5);
  expect(measureStep("punch-landed", 500, "right")).toBeCloseTo(30);
  expect(measureStep("attack-dodged", 56.5, "right")).toBe(0);
});
