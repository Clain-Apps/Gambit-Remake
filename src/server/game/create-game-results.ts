import { calculateSinisterStrength, calculateTotalSkill } from "@/shared-game-rules/find-people";
import type { FighterResult, GameResults, ManagerResult } from "@/shared-types/game/game-results";
import type { Fighter, GameState, Manager } from "./game-state";
import { identifyManager } from "./identify-manager";
import { identifyFighter } from "./identify-people";

// Tells everybody what was hidden, so call it only when the game is over.
export function createGameResults(gameState: GameState): GameResults {
  const { victory } = gameState;
  const managers = gameState.managers
    .map((manager) => describeManager(gameState, manager))
    .toSorted(
      (first, second) =>
        Number(second.id === victory?.playerId) - Number(first.id === victory?.playerId) ||
        Number(first.hasGivenUp) - Number(second.hasGivenUp) ||
        second.money - second.debt - (first.money - first.debt),
    );
  const managerIds = managers.map(({ id }) => id);

  function readPlace({ managerId }: FighterResult): number {
    return managerId === null ? managerIds.length : managerIds.indexOf(managerId);
  }

  return {
    managers,
    fighters: gameState.fighters
      .map(describeFighter)
      .toSorted(
        (first, second) =>
          readPlace(first) - readPlace(second) ||
          Number(first.isDead) - Number(second.isDead) ||
          second.numberOfWins - first.numberOfWins ||
          second.strength + second.fitness - (first.strength + first.fitness),
      ),
  };
}

function describeManager({ fighters }: GameState, manager: Manager): ManagerResult {
  const { id, hasGivenUp, money, loan, employees } = manager;
  return {
    ...identifyManager(manager),
    hasGivenUp,
    money,
    debt: loan?.debt ?? 0,
    lawyerSkill: calculateTotalSkill(employees, "Lawyer"),
    strength: calculateSinisterStrength(employees),
    numberOfFighters: fighters.filter(({ managerId, isDead }) => managerId === id && !isDead)
      .length,
  };
}

function describeFighter(fighter: Fighter): FighterResult {
  const { managerId, strength, fitness, intelligence, aggression, publicity } = fighter;
  const { numberOfFights, numberOfWins, isDead } = fighter;
  return {
    ...identifyFighter(fighter),
    managerId,
    strength,
    fitness,
    intelligence,
    aggression,
    publicity,
    numberOfFights,
    numberOfWins,
    isDead,
  };
}
