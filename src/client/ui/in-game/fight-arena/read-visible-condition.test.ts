import { expect, it } from "vitest";
import type { RecordedFighter, RecordedMoment } from "@/shared-types/game/fight-recording";
import { readFighterAt } from "./read-fight-at";
import { readVisibleCondition } from "./read-visible-condition";

function readConditions(
  moments: Partial<RecordedMoment>[],
  arrival: Partial<RecordedFighter> = {},
) {
  const fighter: RecordedFighter = {
    id: "robert-id",
    name: "Robert",
    build: "ordinary",
    wasAssaulted: false,
    wasHurtInTraining: false,
    statuses: [],
    sweatFromTraining: 0,
    isOvertrained: false,
    moments: moments.map((details, index) => ({
      at: index * 100,
      pose: "standing",
      facing: "right",
      mood: "normal",
      stamina: 1,
      energy: 1,
      spirit: 3,
      ...details,
    })),
    path: [[0, 0, 0]],
    ...arrival,
  };
  return moments.map((_, index) => readVisibleCondition(readFighterAt(fighter, index * 100)));
}

it("bruises a fighter the first time less than a quarter of their stamina is left, for good", () => {
  const staminas = [1, 0.25, 0.24, 0.6].map((stamina) => ({ stamina }));
  expect(readConditions(staminas).map(({ isBruised }) => isBruised)).toEqual([
    false,
    false,
    true,
    true,
  ]);
});

it("makes a fighter sweat only while their energy is low", () => {
  const energies = [1, 0.4, 0.2, 0.9].map((energy) => ({ energy }));
  const sweats = readConditions(energies).map(({ sweat }) => sweat);
  expect(sweats[0]).toBe(0);
  expect(sweats[1]).toBeCloseTo(0.5);
  expect(sweats[2]).toBe(1);
  expect(sweats[3]).toBe(0);
});

it("keeps a fighter who trained sweaty, however much energy they have", () => {
  const energies = [1, 0.4, 0.2, 1].map((energy) => ({ energy }));
  const sweats = readConditions(energies, { sweatFromTraining: 0.8 }).map(({ sweat }) => sweat);
  expect(sweats).toEqual([0.8, 0.8, 1, 0.8]);
});

it("shows an assault heavily and an injury from training mildly, from the first bell", () => {
  const [assaulted] = readConditions([{}], { wasAssaulted: true });
  expect(assaulted).toMatchObject({ wasAssaulted: true, isBruised: false });
  const [hurtInTraining] = readConditions([{}], { wasHurtInTraining: true });
  expect(hurtInTraining).toMatchObject({ wasAssaulted: false, isBruised: true });
});

it("shows on the face what is most the matter", () => {
  const faces = readConditions([
    {},
    { spirit: 4 },
    { stamina: 0.1 },
    { stamina: 0.1, energy: 0.1 },
    { energy: 0.1, mood: "hallucinating" },
    { pose: "victorious" },
  ]).map(({ expression }) => expression);
  expect(faces).toEqual(["neutral", "confident", "pain", "exhausted", "hallucinating", "victory"]);
});

it("shows what a fighter is doing or suffering on their face", () => {
  const faces = readConditions([
    { pose: "knocked-out", stamina: 0 },
    { pose: "feeling-sick" },
    { pose: "being-sick" },
    { pose: "stunned" },
    { pose: "taking-hit" },
    { pose: "kick-wind-up" },
    { pose: "roaring", mood: "rampaging" },
    { pose: "defending", spirit: 0 },
  ]).map(({ expression }) => expression);
  expect(faces).toEqual([
    "knocked-out",
    "sick",
    "sick",
    "stunned",
    "pain",
    "exertion",
    "rampage",
    "scared",
  ]);
});

it("keeps the hallucinating face until the hallucination is over", () => {
  const faces = readConditions(
    (["taking-hit", "being-sick", "kicking", "standing"] as const).map((pose) => ({
      pose,
      mood: "hallucinating",
    })),
  ).map(({ expression }) => expression);
  expect(new Set(faces)).toEqual(new Set(["hallucinating"]));
});
