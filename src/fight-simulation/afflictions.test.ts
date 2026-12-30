import { describe, expect, it } from "vitest";
import { sufferAfflictions } from "./afflictions";
import { placeFighters } from "./enter-arena";
import type { FightCondition } from "./fight-state";
import {
  calculateDamage,
  calculateMaximumStamina,
  readCapabilities,
  readPace,
} from "./fighter-capabilities";
import { createEntrant } from "./fighters-for-tests";
import { changeSpirit } from "./perform-action";
import { createSeededChance } from "./seeded-chance";

function enterAs(condition: Partial<FightCondition>) {
  const [fighter] = placeFighters(
    [createEntrant("Tested", {}, condition), createEntrant("Other")],
    createSeededChance(1),
  );
  return fighter;
}

describe("an injured fighter", () => {
  it("starts on 70% of their stamina, as strong and fit as ever", () => {
    const injured = enterAs({ isInjured: true });
    expect(injured.stamina / calculateMaximumStamina(injured)).toBeCloseTo(0.7);
    expect(readCapabilities(injured, 0).strength).toBe(readCapabilities(enterAs({}), 0).strength);
  });

  it("moves 10% slower", () => {
    const injured = readPace(enterAs({ isInjured: true }), "normal", 0).unitsPerSecond;
    expect(injured / readPace(enterAs({}), "normal", 0).unitsPerSecond).toBeCloseTo(0.9);
  });
});

describe("somebody taking a dive", () => {
  it("pulls their punches", () => {
    const usual = calculateDamage(enterAs({}), enterAs({}), "punch", 0);
    const pulled = calculateDamage(enterAs({ isTakingADive: true }), enterAs({}), "punch", 0);
    expect(pulled).toBeLessThan(usual / 2);
  });

  it("forgets all about it while on a rampage", () => {
    const diver = enterAs({ isTakingADive: true });
    diver.rampageEndsAt = 1000;
    const usual = calculateDamage(enterAs({}), enterAs({}), "punch", 0);
    expect(calculateDamage(diver, enterAs({}), "punch", 0)).toBeGreaterThanOrEqual(usual);
  });

  it("never loses heart", () => {
    const diver = enterAs({ isTakingADive: true });
    changeSpirit(diver, -10, 0);
    expect(diver.spirit).toBe(3);
  });
});

describe("somebody who has trained too much", () => {
  it("never has more than 70% of their energy, and is otherwise as they were", () => {
    const [tired] = placeFighters(
      [createEntrant("Tired", {}, {}, 50), createEntrant("Other")],
      createSeededChance(1),
    );
    expect(tired.energy).toBeCloseTo(7);
    expect(tired.stamina).toBe(enterAs({}).stamina);
    expect(readCapabilities(tired, 0).strength).toBe(readCapabilities(enterAs({}), 0).strength);
  });
});

describe("somebody who starts seeing things", () => {
  function startSeeingThings(distanceToOpponent: number) {
    const [fighter, other] = placeFighters(
      [createEntrant("Tested", {}, { isHallucinating: true }), createEntrant("Other")],
      createSeededChance(1),
    );
    other.position = { x: fighter.position.x + distanceToOpponent, y: fighter.position.y };
    const chance = { ...createSeededChance(1), happens: () => true };
    const state = { now: 1, fighters: [fighter, other], events: [], chance };
    sufferAfflictions(fighter, state, 20);
    return fighter.activity.stages[0]?.pose;
  }

  it("stops and holds their head when nobody is close", () => {
    expect(startSeeingThings(300)).toBe("stunned");
  });

  it("carries on when somebody is right there", () => {
    expect(startSeeingThings(40)).not.toBe("stunned");
  });
});
