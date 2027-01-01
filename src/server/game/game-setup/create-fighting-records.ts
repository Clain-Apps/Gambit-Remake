import { pickByWeight, pickWholeNumber } from "../chance";
import type { Fighter } from "../game-state";
import { shuffle } from "../shuffle";

// Gives fighters a past, so that their fights and wins are worth researching. Only the totals are
// kept: these fights are not part of this game's own history.
export function createFightingRecords(fighters: Fighter[], fightsPerFighter: number): void {
  for (let fight = 0; fight < fighters.length * fightsPerFighter; fight += 1) {
    const opponents = shuffle(fighters).slice(0, pickWholeNumber(2, 4));
    for (const fighter of opponents) fighter.numberOfFights += 1;
    pickByWeight(opponents, readFightingStrength).numberOfWins += 1;
  }
}

function readFightingStrength(fighter: Fighter): number {
  const { strength, fitness, aggression, intelligence, skill } = fighter;
  return Math.round(strength + fitness + aggression / 2 + intelligence + skill / 2);
}
