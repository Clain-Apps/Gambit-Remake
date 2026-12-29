import { describe, expect, it } from "vitest";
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

  it("never loses heart", () => {
    const diver = enterAs({ isTakingADive: true });
    changeSpirit(diver, -10);
    expect(diver.spirit).toBe(3);
  });
});
