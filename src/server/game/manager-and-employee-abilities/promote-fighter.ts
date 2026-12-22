import type { GameState, ManagerOrder } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";
import {
  findOrderingManager,
  findPerformingEmployee,
  findTargetFighter,
} from "./order-participants";

export function promoteFighter(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  const gain = findPerformingEmployee(gameState, order)?.skill ?? 0;
  fighter.publicity += gain;
  recordActivity(gameState, findOrderingManager(gameState, order), {
    kind: "result",
    subject: `${fighter.name} promoted`,
    message: `${fighter.name}'s publicity went up by ${gain}.`,
    people: [referToFighter(fighter)],
  });
}
