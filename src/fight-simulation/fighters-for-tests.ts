import type { FightCondition, FightEntrant, FighterStats, FightSetup } from "./fight-state";

// Only for tests.
export const ordinaryStats: FighterStats = {
  strength: 3,
  fitness: 3,
  aggression: 3,
  intelligence: 5,
  skill: 0,
};

export function createEntrant(
  name: string,
  stats: Partial<FighterStats> = {},
  condition: Partial<FightCondition> = {},
  exhaustion = 0,
): FightEntrant {
  return {
    id: `${name.toLowerCase()}-id`,
    name,
    stats: { ...ordinaryStats, ...stats },
    exhaustion,
    condition: {
      isInjured: false,
      wasAssaulted: false,
      isDoped: false,
      isSick: false,
      isHallucinating: false,
      isTakingADive: false,
      ...condition,
    },
  };
}

export function createTestSetup(entrants: FightEntrant[], seed = 1): FightSetup {
  return { seed, entrants, maximumSeconds: 120 };
}
