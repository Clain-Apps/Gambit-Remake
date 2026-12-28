import { injuryRules } from "./injury-rules";

// Training builds a fighter for good, and wears them out for now. Exhaustion goes from 0 to 100.
export const trainingRules = {
  exhaustionPerSession: 25,
  maximumExhaustion: 100,
  recoveredEachWeek: 20,
  // Of an injury in one session, from how exhausted the fighter already is.
  injuryChance: { whenFresh: 2, perExhaustion: 0.3 },
};

export function calculateTrainingInjuryChance(exhaustion: number, isInjured = false): number {
  const { whenFresh, perExhaustion } = trainingRules.injuryChance;
  const multiplier = isInjured ? injuryRules.injuredTrainingMultiplier : 1;
  return Math.min(100, Math.round((whenFresh + perExhaustion * exhaustion) * multiplier));
}

export function addTrainingExhaustion(exhaustion: number, numberOfSessions = 1): number {
  const { exhaustionPerSession, maximumExhaustion } = trainingRules;
  return Math.min(maximumExhaustion, exhaustion + exhaustionPerSession * numberOfSessions);
}

export function recoverFromExhaustion(exhaustion: number, numberOfWeeks = 1): number {
  return Math.max(0, exhaustion - trainingRules.recoveredEachWeek * numberOfWeeks);
}

export function isTooExhaustedToTrain(exhaustion: number): boolean {
  return exhaustion >= trainingRules.maximumExhaustion;
}
