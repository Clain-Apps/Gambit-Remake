import { expect, it } from "vitest";
import { placeFighters } from "./enter-arena";
import {
  calculateDamage,
  calculateEnergyRegainedPerSecond,
  calculateMaximumStamina,
  calculateRecovery,
  readAttackHaste,
  readCapabilities,
} from "./fighter-capabilities";
import type { FighterStats } from "./fight-state";
import { createEntrant } from "./fighters-for-tests";
import { createSeededChance } from "./seeded-chance";

function readBodyOf(stats: Partial<FighterStats>) {
  const [fighter, target] = placeFighters(
    [createEntrant("Tested", stats), createEntrant("Target")],
    createSeededChance(1),
  );
  return {
    damage: calculateDamage(fighter, target, "punch", 0),
    speed: readCapabilities(fighter, 0).speed,
    haste: readAttackHaste(fighter, 0),
    stamina: calculateMaximumStamina(fighter),
    energyRegained: calculateEnergyRegainedPerSecond(fighter, 0),
    recovery: calculateRecovery(fighter, 0),
  };
}

it("gives aggressive fighters damage and speed, but no stamina or recovery", () => {
  const ordinary = readBodyOf({});
  const aggressive = readBodyOf({ aggression: 8 });
  expect(aggressive.damage).toBeGreaterThan(ordinary.damage);
  expect(aggressive.speed).toBeGreaterThan(ordinary.speed);
  // Haste is a share of the usual time, so less is faster.
  expect(aggressive.haste).toBeLessThan(ordinary.haste);
  expect(aggressive.stamina).toBe(ordinary.stamina);
  expect(aggressive.energyRegained).toBe(ordinary.energyRegained);
  expect(aggressive.recovery).toEqual(ordinary.recovery);
});

it("gives strength more damage than aggression does", () => {
  expect(readBodyOf({ strength: 6 }).damage).toBeGreaterThan(readBodyOf({ aggression: 6 }).damage);
});
