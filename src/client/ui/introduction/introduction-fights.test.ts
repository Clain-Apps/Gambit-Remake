import { describe, expect, it } from "vitest";
import {
  createFairFight,
  createOpeningFight,
  createOpeningPair,
  createPracticePair,
  createResearchPair,
} from "./introduction-fights";
import { learnFacts } from "./research";

describe("the opening fight", () => {
  it("is lost by whoever the player picks, and is over soon", () => {
    const pair = createOpeningPair();
    for (const { id } of pair) {
      const { recording } = createOpeningFight(pair, id);
      expect(recording.winnerId).toBe(pair.find((fighter) => fighter.id !== id)!.id);
      expect(recording.durationMilliseconds).toBeLessThan(30_000);
    }
  });

  it("gives nothing away beforehand: both look equally strong and fit", () => {
    const [first, second] = createOpeningPair();
    expect(first.portrait.body).toBe(second.portrait.body);
  });
});

it("nearly always rewards betting on the better fighter once there is something to find out", () => {
  const pair = createResearchPair();
  const wins = Array.from({ length: 20 }, (_, index) => createFairFight(pair, index * 100 + 1))
    .map(({ winnerId }) => winnerId)
    .filter((winnerId) => winnerId === pair[1].id);
  expect(wins.length).toBeGreaterThan(17);
});

it("never pits a practice fighter against themselves", () => {
  for (let count = 0; count < 200; count += 1) {
    const [first, second] = createPracticePair();
    expect(first.id).not.toBe(second.id);
    expect(first.facts.numberOfWins).toBeLessThanOrEqual(first.facts.numberOfFights);
  }
});

describe("research", () => {
  it("answers the player's own question first, and leaves something unknown", () => {
    const learned = learnFacts([], "record");
    expect(learned).toHaveLength(4);
    expect(learned).toEqual(expect.arrayContaining(["numberOfFights", "numberOfWins"]));
  });

  it("only teaches what is not known yet", () => {
    const everything = learnFacts(learnFacts([], null), null);
    expect(new Set(everything).size).toBe(7);
    expect(everything).toHaveLength(7);
  });
});
