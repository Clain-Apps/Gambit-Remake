import { describe, expect, it } from "vitest";
import { measureRoomToEdge } from "./arena";
import { createEntrant, createTestSetup } from "./fighters-for-tests";
import { simulateFight } from "./simulate-fight";

const fourFighters = [
  createEntrant("Brute", { strength: 9, fitness: 2, aggression: 9, intelligence: 2 }),
  createEntrant("Thinker", { intelligence: 10, aggression: 1 }),
  createEntrant("Coward", { intelligence: 1, aggression: 0 }),
  createEntrant("Ordinary"),
];
const seeds = Array.from({ length: 25 }, (_, index) => index);

describe("a fight", () => {
  it("is the same every time for the same seed, and different for another", () => {
    const setup = createTestSetup(fourFighters, 7);
    expect(simulateFight(setup)).toEqual(simulateFight(setup));
    expect(simulateFight({ ...setup, seed: 8 }).recording).not.toEqual(
      simulateFight(setup).recording,
    );
  });

  it("does not change when its decisions are being logged", () => {
    const setup = createTestSetup(fourFighters, 7);
    const logged = simulateFight(setup, { keepsDecisions: true });
    expect(logged.decisions.length).toBeGreaterThan(50);
    expect(logged.recording).toEqual(simulateFight(setup).recording);
  });

  it("records what training and an assault did to somebody beforehand", () => {
    const { recording } = simulateFight(
      createTestSetup([
        createEntrant("Rested"),
        createEntrant("Trained", {}, {}, 25),
        createEntrant("Recovering", {}, { isInjured: true }, 5),
        createEntrant("Assaulted", {}, { isInjured: true, wasAssaulted: true }),
      ]),
    );
    expect(recording.fighters).toMatchObject([
      { sweatFromTraining: 0, wasHurtInTraining: false, wasAssaulted: false },
      { sweatFromTraining: 1, wasHurtInTraining: false, wasAssaulted: false },
      { sweatFromTraining: 0.2, wasHurtInTraining: true, wasAssaulted: false },
      { sweatFromTraining: 0, wasHurtInTraining: false, wasAssaulted: true },
    ]);
  });

  it("ends with one fighter standing, or a draw", () => {
    for (const seed of seeds) {
      const { recording, winnerId, isOutOfTime } = simulateFight(
        createTestSetup(fourFighters, seed),
      );
      const standing = recording.fighters.filter(
        ({ moments }) => moments.at(-1)?.pose !== "knocked-out",
      );
      if (winnerId !== null) expect(standing.map(({ id }) => id)).toEqual([winnerId]);
      else expect(isOutOfTime ? standing.length > 1 : standing.length === 0).toBe(true);
    }
  });

  it("keeps everybody inside the arena", () => {
    for (const seed of seeds) {
      const { recording } = simulateFight(createTestSetup(fourFighters, seed));
      const points = recording.fighters.flatMap(({ path }) => path);
      for (const [, x, y] of points) expect(measureRoomToEdge({ x, y })).toBeGreaterThan(-0.5);
    }
  });

  it("records times in order, and stays small enough to send to a phone", () => {
    for (const seed of seeds) {
      const { recording } = simulateFight(createTestSetup(fourFighters, seed));
      for (const { path, moments } of recording.fighters) {
        const pathTimes = path.map(([at]) => at);
        expect(pathTimes).toEqual(pathTimes.toSorted((one, other) => one - other));
        const momentTimes = moments.map(({ at }) => at);
        expect(momentTimes).toEqual(momentTimes.toSorted((one, other) => one - other));
      }
      expect(JSON.stringify(recording).length).toBeLessThan(150_000);
    }
  });

  it("is a draw when time runs out", () => {
    const setup = { ...createTestSetup(fourFighters), maximumSeconds: 1 };
    expect(simulateFight(setup)).toMatchObject({ winnerId: null, isOutOfTime: true });
  });

  it("is won unopposed by a lone fighter, and drawn by nobody", () => {
    const lone = createEntrant("Lone");
    expect(simulateFight(createTestSetup([lone])).winnerId).toBe("lone-id");
    expect(simulateFight(createTestSetup([])).winnerId).toBeNull();
  });

  it("never tells spectators a fighter's stats or what was done to them", () => {
    const poisoned = createEntrant("Poisoned", {}, { isSick: true, isTakingADive: true });
    const { recording } = simulateFight(createTestSetup([poisoned, createEntrant("Rival")]));
    expect(JSON.stringify(recording)).not.toMatch(/strength|intelligence|isSick|isTakingADive/);
  });
});
