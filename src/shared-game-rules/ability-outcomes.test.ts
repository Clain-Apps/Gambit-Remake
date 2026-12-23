import { describe, expect, it } from "vitest";
import {
  calculateAttackChance,
  calculateChanceOfGuilt,
  calculateChanceToNoticeCrime,
  calculateDrugIncome,
  calculateSentence,
  calculateTrainingProgress,
  countFighterFactsLearned,
  lowestAcceptableShares,
  poisonEffectChances,
  weighOffer,
} from "./ability-outcomes";

describe("attack chances", () => {
  it.each([
    { guardSkill: 0, chance: 85 },
    { guardSkill: 1, chance: 20 },
    { guardSkill: 2, chance: 15 },
  ])("assault with skill 2 against guard skill $guardSkill is $chance%", (example) => {
    expect(calculateAttackChance("assault-fighter", 2, example.guardSkill)).toBe(example.chance);
  });

  it("stay between 0 and 100", () => {
    expect(calculateAttackChance("poison-fighter", 3, 0)).toBe(100);
    expect(calculateAttackChance("murder-fighter", 1, 9)).toBe(0);
  });

  it("split a poisoning over every effect", () => {
    const { sickness, hallucination, death } = poisonEffectChances;
    expect(sickness + hallucination + death).toBe(100);
  });
});

describe("contract offers", () => {
  it("weigh $4 on a $5 ask as enough for 4 of the 6 minimums", () => {
    expect(weighOffer(4, 5)).toEqual({ sharesMet: 4, percentage: 70 });
  });

  it("are always enough at full pay, and never below half", () => {
    expect(weighOffer(5, 5)).toEqual({ sharesMet: 6, percentage: 100 });
    expect(weighOffer(2, 5)).toEqual({ sharesMet: 0, percentage: 0 });
  });

  it("have shares that together are 100%", () => {
    const total = lowestAcceptableShares.reduce((sum, { percentage }) => sum + percentage, 0);
    expect(total).toBe(100);
  });
});

it("court, surveillance, training, research and drugs keep the original numbers", () => {
  expect(calculateChanceOfGuilt(2, 1)).toBe(80);
  expect(calculateChanceOfGuilt(3, 0)).toBe(100);
  expect(calculateChanceOfGuilt(1, 3)).toBe(0);
  expect(calculateSentence(["murder-fighter"]).weeksInJail).toBe(1);
  expect(calculateSentence(["assault-fighter"])).toEqual({ fineShare: 0.15, weeksInJail: 0 });
  expect(calculateSentence(["assault-fighter", "assault-fighter"])).toEqual({
    fineShare: expect.closeTo(0.225),
    weeksInJail: 1,
  });
  expect(calculateChanceToNoticeCrime(3)).toBe(100);
  expect(calculateTrainingProgress(null)).toBe(1);
  expect(calculateTrainingProgress(3)).toBe(3);
  expect(countFighterFactsLearned(null)).toBe(4);
  expect(countFighterFactsLearned({ profession: "Talent Scout", skill: 2 })).toBe(5);
  expect(countFighterFactsLearned({ profession: "Private Agent", skill: 2 })).toBe(7);
  expect(calculateDrugIncome(1, 2)).toBe(351);
});
