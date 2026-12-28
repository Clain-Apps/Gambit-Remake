import type { GameState, ManagerOrder } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";
import {
  findOrderingManager,
  findPerformingEmployee,
  findTargetFighter,
} from "./order-participants";

export function guardFighter(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  fighter.condition.totalGuardSkill += findPerformingEmployee(gameState, order)?.skill ?? 0;
  recordActivity(gameState, findOrderingManager(gameState, order), {
    kind: "result",
    topic: "guard-fighter",
    subject: `${fighter.name} guarded`,
    message: `${order.performerName} is guarding ${fighter.name} this week.`,
    people: [referToFighter(fighter)],
  });
}
