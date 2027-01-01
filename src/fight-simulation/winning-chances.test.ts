import { describe, expect, it } from "vitest";
import { measureAgainstOrdinary } from "./measure-against-ordinary-for-tests";

// What the betting rests on: a better fighter should usually win, for reasons that can be seen. The
// limits leave room for tuning.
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
    ["skill", { skill: 10 }, {}],
    ["doping", {}, { isDoped: true }],
  ])("is helped by more %s, without being certain", (_, stats, condition) => {
    const { winRate } = measureAgainstOrdinary(stats, condition);
    expect(winRate).toBeGreaterThan(0.55);
    expect(winRate).toBeLessThan(0.85);
  });

  it.each([
    ["an injury", { isInjured: true }, 0.4],
    ["sickness", { isSick: true }, 0.3],
    ["hallucinations", { isHallucinating: true }, 0.47],
    ["taking a dive", { isTakingADive: true }, 0.1],
  ])("is made harder by %s", (_, condition, highestWinRate) => {
    expect(measureAgainstOrdinary({}, condition).winRate).toBeLessThan(highestWinRate);
  });

  it("is harder for a fighter who has trained too much", () => {
    expect(measureAgainstOrdinary({}, {}, 1, 400, 50).winRate).toBeLessThan(0.48);
  });

  it.each([{ strength: 4 }, { fitness: 4 }])(
    "is helped, without being certain, by one training session in the week of the fight, with %o",
    (stats) => {
      const { winRate } = measureAgainstOrdinary(stats, {}, 1, 150, 25);
      expect(winRate).toBeGreaterThan(0.35);
      expect(winRate).toBeLessThan(0.85);
    },
  );
});

it("gives a clearly better fighter most of the four-way fights, but not all", () => {
  const better = { strength: 5, fitness: 5, intelligence: 8 };
  const { winRate } = measureAgainstOrdinary(better, {}, 3);
  expect(winRate).toBeGreaterThan(0.5);
  expect(winRate).toBeLessThan(0.75);
});

it("does not let a hair's breadth of speed decide a fight", () => {
  const { winRate } = measureAgainstOrdinary({ fitness: 3.01 }, {}, 1, 400);
  expect(winRate).toBeGreaterThan(0.4);
  expect(winRate).toBeLessThan(0.6);
});

describe("aggression", () => {
  it("helps one on one, but gains little against three", () => {
    expect(measureAgainstOrdinary({ aggression: 9 }).winRate).toBeGreaterThan(0.5);
    // Fair share is a quarter. Stunning punches help whoever throws the most of them a little.
    const { winRate } = measureAgainstOrdinary({ aggression: 9 }, {}, 3);
    expect(winRate).toBeLessThan(0.4);
  });

  it.each([
    [1, 0.15],
    [3, 0.2],
  ])("is never an advantage to lack, against %i", (opponentCount, highestWinRate) => {
    const { winRate } = measureAgainstOrdinary({ aggression: 0 }, {}, opponentCount);
    expect(winRate).toBeLessThan(highestWinRate);
  });
});
