import { pickWholeNumber } from "../chance";
import type { Fighter, FighterCondition } from "../game-state";

export function createFighter(name: string): Fighter {
  return {
    id: crypto.randomUUID(),
    name,
    portrait: null,
    strength: pickWholeNumber(1, 4),
    fitness: pickWholeNumber(1, 4),
    intelligence: pickWholeNumber(1, 10),
    aggression: pickWholeNumber(1, 5),
    numberOfFights: 0,
    numberOfWins: 0,
    publicity: 0,
    trainingProgress: 0,
    isDead: false,
    managerId: null,
    contract: null,
    requestedContract: null,
    condition: createFreshCondition(),
  };
}

export function createFreshCondition(): FighterCondition {
  return {
    isInjured: false,
    isDoped: false,
    isSick: false,
    isHallucinating: false,
    isTakingADive: false,
    totalGuardSkill: 0,
    watcher: null,
  };
}
