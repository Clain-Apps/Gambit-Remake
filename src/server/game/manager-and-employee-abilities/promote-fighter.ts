import type { GameState, ManagerOrder } from "../game-state";
import { findPerformingEmployee, findTargetFighter } from "./order-participants";
import { reportOnFighter } from "./report-on-fighter";

export function promoteFighter(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  const gain = findPerformingEmployee(gameState, order)?.skill ?? 0;
  fighter.publicity += gain;
  reportOnFighter(
    gameState,
    order,
    `${fighter.name} promoted`,
    `${fighter.name}'s publicity went up by ${gain}.`,
  );
}
