import { expect, it } from "vitest";
import { placeFighters } from "@/fight-simulation/enter-arena";
import type { FighterStats } from "@/fight-simulation/fight-state";
import {
  calculateDamage,
  calculateEnergyRegainedPerSecond,
  calculateMaximumStamina,
  calculateRecovery,
  readAttackHaste,
  readCapabilities,
} from "@/fight-simulation/fighter-capabilities";
import { createEntrant, ordinaryStats } from "@/fight-simulation/fighters-for-tests";
import { createSeededChance } from "@/fight-simulation/seeded-chance";
import { effectsOfOnePoint } from "./measured-effects";

function readBodyOf(stats: Partial<FighterStats>) {
  const [fighter, target] = placeFighters(
    [createEntrant("Tested", stats), createEntrant("Target")],
    createSeededChance(1),
  );
  return {
    damage: calculateDamage(fighter, target, "punch", 0),
    speed: readCapabilities(fighter, 0).speed,
    stamina: calculateMaximumStamina(fighter),
    staminaPerRest: calculateRecovery(fighter, 0).stamina,
    energyRegained: calculateEnergyRegainedPerSecond(fighter, 0),
    attackTime: readAttackHaste(fighter, 0),
  };
}

it.each(Object.entries(effectsOfOnePoint))(
  "tells players what a point of %s really does",
  (statName, effects) => {
    const before = readBodyOf({});
    const after = readBodyOf({ [statName]: ordinaryStats[statName as keyof FighterStats] + 1 });
    for (const [name, percentage] of Object.entries(effects)) {
      const measure = name as keyof typeof before;
      expect(Math.round((after[measure] / before[measure] - 1) * 100), name).toBe(percentage);
    }
  },
);
