import type { GameState, ManagerOrder } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";
import { findOrderingManager, findTargetFighter } from "./order-participants";

export function takeADive(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  fighter.condition.isTakingADive = true;
  recordActivity(gameState, findOrderingManager(gameState, order), {
    kind: "result",
    topic: "take-a-dive",
    subject: `${fighter.name} will dive`,
    message: `${fighter.name} has agreed to take a dive in this week's fight.`,
    people: [referToFighter(fighter)],
  });
}
