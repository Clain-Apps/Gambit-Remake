import { chooseFighterLook } from "@/shared-game-rules/fighter-physique";
import { anyBodyPortraits } from "@/shared-types/game/portrait";
import { happensWithPercentage, pickOne, pickWholeNumber } from "../chance";
import type { Fighter, FighterCondition } from "../game-state";

// How many new fighters are one of the heads that go on any body.
const anyBodyPercentage = 25;

export function createFighter(name: string): Fighter {
  const strength = pickWholeNumber(1, 4);
  const fitness = pickWholeNumber(1, 4);
  const head = happensWithPercentage(anyBodyPercentage) ? pickOne(anyBodyPortraits) : undefined;
  return {
    id: crypto.randomUUID(),
    name,
    ...chooseFighterLook(head ?? null, { strength, fitness }),
    strength,
    fitness,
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
