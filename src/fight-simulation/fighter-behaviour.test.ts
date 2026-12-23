import { describe, expect, it } from "vitest";
import type { FightCondition, FighterStats } from "./fight-state";
import { createEntrant, createTestSetup } from "./fighters-for-tests";
import { measureFights, type FighterMeasurement } from "./measure-fights";

// What the betting rests on: a better fighter should usually win, for reasons that can be seen. The
// seeds are fixed, so these never fail by bad luck. The limits leave room for tuning.
const fightCountForWinning = 150;
// Behaviour differs so much that far fewer fights show it.
const fightCountForBehaviour = 60;

function measureAgainstOrdinary(
  stats: Partial<FighterStats>,
  condition: Partial<FightCondition> = {},
  opponentCount = 1,
  fightCount = fightCountForWinning,
): FighterMeasurement & { winRate: number; drawRate: number } {
  const opponents = ["Adam", "Boris", "Carl"]
    .slice(0, opponentCount)
    .map((name) => createEntrant(name));
  const setup = createTestSetup([createEntrant("Tested", stats, condition), ...opponents]);
  const { fighters, draws } = measureFights(setup, fightCount);
  return {
    ...fighters[0],
    winRate: fighters[0].wins / fightCount,
    drawRate: draws / fightCount,
  };
}

describe("winning one on one", () => {
  it("is an even chance for equal fighters", () => {
    const { winRate, drawRate } = measureAgainstOrdinary({});
    expect(winRate).toBeGreaterThan(0.4);
    expect(winRate).toBeLessThan(0.6);
    expect(drawRate).toBeLessThan(0.05);
  });

  it.each([
    ["strength", { strength: 5 }, {}],
    ["fitness", { fitness: 5 }, {}],
    ["intelligence", { intelligence: 10 }, {}],
    ["doping", {}, { isDoped: true }],
  ])("is helped by more %s, without being certain", (_, stats, condition) => {
    const { winRate } = measureAgainstOrdinary(stats, condition);
    expect(winRate).toBeGreaterThan(0.55);
    expect(winRate).toBeLessThan(0.85);
  });

  it.each([
    ["an injury", { isInjured: true }, 0.35],
    ["sickness", { isSick: true }, 0.25],
    ["hallucinations", { isHallucinating: true }, 0.47],
    ["taking a dive", { isTakingADive: true }, 0.1],
  ])("is made harder by %s", (_, condition, highestWinRate) => {
    expect(measureAgainstOrdinary({}, condition).winRate).toBeLessThan(highestWinRate);
  });
});

it("gives a clearly better fighter most of the four-way fights, but not all", () => {
  const better = { strength: 5, fitness: 5, intelligence: 8 };
  const { winRate } = measureAgainstOrdinary(better, {}, 3);
  expect(winRate).toBeGreaterThan(0.55);
  expect(winRate).toBeLessThan(0.85);
});

describe("stats show in how a fighter behaves", () => {
  it("clever fighters look behind them far more often, and aggressive ones less", () => {
    const stupid = measureAgainstOrdinary({ intelligence: 1 }, {}, 3, fightCountForBehaviour);
    const clever = measureAgainstOrdinary({ intelligence: 10 }, {}, 3, fightCountForBehaviour);
    const aggressive = measureAgainstOrdinary({ aggression: 9 }, {}, 3, fightCountForBehaviour);
    const calm = measureAgainstOrdinary({ aggression: 1 }, {}, 3, fightCountForBehaviour);
    expect(clever.looksBehindPerFight).toBeGreaterThan(stupid.looksBehindPerFight * 1.5);
    expect(calm.looksBehindPerFight).toBeGreaterThan(aggressive.looksBehindPerFight * 1.5);
  });

  it("aggressive fighters spend more of the fight attacking, and go on more rampages", () => {
    const aggressive = measureAgainstOrdinary({ aggression: 9 }, {}, 3, fightCountForBehaviour);
    const calm = measureAgainstOrdinary({ aggression: 1 }, {}, 3, fightCountForBehaviour);
    expect(aggressive.shareOfTimeByIntention.engage).toBeGreaterThan(
      calm.shareOfTimeByIntention.engage + 0.2,
    );
    expect(aggressive.rampagesPerFight).toBeGreaterThan(calm.rampagesPerFight * 2);
  });

  it("strong fighters hit harder", () => {
    const strong = measureAgainstOrdinary({ strength: 9 }, {}, 1, fightCountForBehaviour);
    const weak = measureAgainstOrdinary({ strength: 1 }, {}, 1, fightCountForBehaviour);
    expect(strong.damagePerLandedAttack).toBeGreaterThan(weak.damagePerLandedAttack * 2);
  });
});
