import { describe, expect, it } from "vitest";
import type { FighterStats } from "./fight-state";
import { placeFighters } from "./enter-arena";
import type { FightingFighter, FightState } from "./fight-state";
import { createEntrant } from "./fighters-for-tests";
import { landStrikes, weighAnswers } from "./land-strikes";
import { startAction } from "./perform-action";
import { createSeededChance } from "./seeded-chance";

// Three fighters in a row, all within reach of the one in the middle.
function createCloseFight(): FightState & Record<"left" | "middle" | "right", FightingFighter> {
  const chance = createSeededChance(1);
  const entrants = ["Left", "Middle", "Right"].map((name) => createEntrant(name));
  const fighters = placeFighters(entrants, chance);
  const [left, middle, right] = fighters;
  fighters.forEach((fighter, index) => {
    fighter.position = { x: 350 + index * 35, y: 170 };
    fighter.facing = "right";
  });
  right.facing = "left";
  return { now: 1000, chance, events: [], fighters, left, middle, right };
}

describe("attacks that land at the same instant", () => {
  it("both count, so two fighters can knock each other out", () => {
    const fight = createCloseFight();
    const { left, middle } = fight;
    middle.facing = "left";
    for (const fighter of [left, middle]) {
      fighter.stamina = 0.1;
      startAction(fighter, "punch", 0, 0);
    }
    landStrikes(fight, [
      { attacker: left, kind: "punch", targetId: middle.id },
      { attacker: middle, kind: "punch", targetId: left.id },
    ]);
    expect([left.isKnockedOut, middle.isKnockedOut]).toEqual([true, true]);
  });

  it("add up, whatever order they are listed in", () => {
    const damage = [false, true].map((isReversed) => {
      const fight = createCloseFight();
      const { left, middle, right } = fight;
      const before = middle.stamina;
      startAction(middle, "kick", 0, 0);
      const strikes = [left, right].map((attacker) => ({
        attacker,
        kind: "punch" as const,
        targetId: middle.id,
      }));
      landStrikes(fight, isReversed ? strikes.toReversed() : strikes);
      return before - middle.stamina;
    });
    expect(damage[0]).toBeCloseTo(2 * (0.5 + 3 * 0.3));
    expect(damage[1]).toBeCloseTo(damage[0]);
  });
});

it("cannot be answered from behind, and tells the target who is there", () => {
  const fight = createCloseFight();
  const { left, middle } = fight;
  startAction(middle, "guard", 0, 0);
  landStrikes(fight, [{ attacker: left, kind: "punch", targetId: middle.id }]);
  expect(fight.events[0].kind).toBe("punch-landed");
  expect(middle.memory.has(left.id)).toBe(true);
});

it("interrupts whatever the target was doing", () => {
  const fight = createCloseFight();
  const { left, middle } = fight;
  startAction(middle, "kick", 0, 0);
  landStrikes(fight, [{ attacker: left, kind: "punch", targetId: middle.id }]);
  expect(middle.activity.name).toBe("take-hit");
});

it("misses somebody who has moved out of reach", () => {
  const fight = createCloseFight();
  const { left, right } = fight;
  const before = right.stamina;
  landStrikes(fight, [{ attacker: left, kind: "kick", targetId: right.id }]);
  expect(fight.events[0].kind).toBe("attack-missed");
  expect(right.stamina).toBe(before);
});

it("leaves an exhausted attacker with less behind the punch", () => {
  const [fresh, tired] = [10, 0].map((energy) => {
    const fight = createCloseFight();
    fight.left.energy = energy;
    const before = fight.middle.stamina;
    landStrikes(fight, [{ attacker: fight.left, kind: "punch", targetId: fight.middle.id }]);
    return before - fight.middle.stamina;
  });
  expect(tired).toBeCloseTo(fresh / 2);
});

describe("blocking and dodging", () => {
  function readShares(
    mine: Partial<FighterStats>,
    theirs: Partial<FighterStats> = {},
    action: "guard" | "watch" = "guard",
  ): Record<"dodge" | "block" | "hit", number> {
    const [target, attacker] = placeFighters(
      [createEntrant("Target", mine), createEntrant("Attacker", theirs)],
      createSeededChance(1),
    );
    target.position = { x: 380, y: 170 };
    target.facing = "right";
    attacker.position = { x: 420, y: 170 };
    startAction(target, action, 0, 0);
    const { dodge, block, hit } = weighAnswers(attacker, target, "punch", 0);
    const total = dodge + block + hit;
    return { dodge: dodge / total, block: block / total, hit: hit / total };
  }

  it("guarding stops most attacks from an equal", () => {
    expect(readShares({}).hit).toBeLessThan(0.2);
    expect(readShares({}, {}, "watch").hit).toBeGreaterThan(readShares({}).hit * 2.5);
  });

  it("being fitter helps to dodge, and being stronger to block", () => {
    const equal = readShares({});
    expect(readShares({ fitness: 6 }).dodge).toBeGreaterThan(equal.dodge * 1.3);
    expect(readShares({ strength: 6 }).block).toBeGreaterThan(equal.block * 1.1);
    expect(readShares({}, { fitness: 6 }).dodge).toBeLessThan(equal.dodge);
    expect(readShares({}, { strength: 6 }).block).toBeLessThan(equal.block);
  });

  it("strength and fitness matter far more to it than intelligence", () => {
    const gainFromIntelligence = readShares({}).hit - readShares({ intelligence: 8 }).hit;
    const gainFromBody = readShares({}).hit - readShares({ strength: 6, fitness: 6 }).hit;
    expect(gainFromBody).toBeGreaterThan(gainFromIntelligence * 2);
  });
});
