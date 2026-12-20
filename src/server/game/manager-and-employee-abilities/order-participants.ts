import type { Employee } from "@/shared-types/game/employee";
import { findFighter, findManager } from "../find-in-game";
import type { Fighter, GameState, Manager, ManagerOrder } from "../game-state";

export function findOrderingManager(gameState: GameState, order: ManagerOrder): Manager {
  const manager = findManager(gameState, order.managerId);
  if (manager === undefined) throw new Error("An order was given by somebody outside the game.");
  return manager;
}

// Undefined when the manager does it in person.
export function findPerformingEmployee(
  gameState: GameState,
  order: ManagerOrder,
): Employee | undefined {
  return findOrderingManager(gameState, order).employees.find(({ id }) => id === order.performerId);
}

export function findTargetFighter(gameState: GameState, order: ManagerOrder): Fighter {
  const fighter = findFighter(gameState, order.targetId);
  if (fighter === undefined) throw new Error("An order is aimed at an unknown fighter.");
  return fighter;
}

export function findTargetManager(gameState: GameState, order: ManagerOrder): Manager {
  const manager = findManager(gameState, order.targetId);
  if (manager === undefined) throw new Error("An order is aimed at an unknown manager.");
  return manager;
}
