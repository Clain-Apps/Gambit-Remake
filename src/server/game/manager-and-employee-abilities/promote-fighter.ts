import { countPublicityGained, weeksPerPointLost } from "@/shared-game-rules/publicity-rules";
import type { GameState, ManagerOrder } from "../game-state";
import { findPerformingEmployee, findTargetFighter } from "./order-participants";
import { reportOnFighter } from "./report-on-fighter";

export function promoteFighter(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  const skill = findPerformingEmployee(gameState, order)?.skill ?? 0;
  const gain = countPublicityGained(fighter.publicity, skill);
  fighter.publicity += gain;
  fighter.publicityFadesAfterWeek = gameState.weekNumber + weeksPerPointLost;
  reportOnFighter(
    gameState,
    order,
    `${fighter.name} promoted`,
    `${fighter.name}'s publicity went up by ${gain}, to ${fighter.publicity}.`,
  );
}
