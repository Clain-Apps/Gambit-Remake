import type { FighterFactName, FighterFacts, FighterFactValues } from "@/shared-types/game/fighter";
import { findManager } from "./find-in-game";
import type { Fighter, GameState, Manager } from "./game-state";
import { shuffle } from "./shuffle";

// Everything there is to know about a fighter, as it is now.
export function readAllFighterFacts(
  gameState: GameState,
  fighter: Fighter,
): Required<FighterFacts> {
  const values: FighterFactValues = {
    strength: fighter.strength,
    fitness: fighter.fitness,
    intelligence: fighter.intelligence,
    aggression: fighter.aggression,
    numberOfFights: fighter.numberOfFights,
    numberOfWins: fighter.numberOfWins,
    publicity: fighter.publicity,
    managerName: findManager(gameState, fighter.managerId)?.name ?? null,
  };
  const { weekNumber } = gameState;
  return Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, { value, observedInWeek: weekNumber }]),
  ) as Required<FighterFacts>;
}

// The manager now knows this fighter exists. Anything already learned is kept.
export function hearOfFighter(manager: Manager, fighterId: string): void {
  if (!manager.fighterFacts.has(fighterId)) manager.fighterFacts.set(fighterId, {});
}

// Learns random facts, skipping any already learned this week. Facts from earlier weeks that are not
// picked keep their old value and the week they were observed.
export function learnFighterFacts(
  gameState: GameState,
  manager: Manager,
  fighter: Fighter,
  numberOfFacts: number,
): FighterFactName[] {
  const knownFacts = manager.fighterFacts.get(fighter.id) ?? {};
  const currentFacts = readAllFighterFacts(gameState, fighter);
  const learnableNames = (Object.keys(currentFacts) as FighterFactName[]).filter(
    (name) => knownFacts[name]?.observedInWeek !== gameState.weekNumber,
  );
  const learnedNames = shuffle(learnableNames).slice(0, numberOfFacts);
  const learnedFacts = Object.fromEntries(learnedNames.map((name) => [name, currentFacts[name]]));
  manager.fighterFacts.set(fighter.id, { ...knownFacts, ...learnedFacts });
  return learnedNames;
}

// A manager keeps what they knew of a fighter who leaves them, as it was when he left.
export function rememberFormerFighter(
  gameState: GameState,
  manager: Manager,
  fighter: Fighter,
): void {
  manager.fighterFacts.set(fighter.id, readAllFighterFacts(gameState, fighter));
}
