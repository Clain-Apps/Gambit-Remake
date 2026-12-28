import type { GameState, ManagerOrder } from "../game-state";
import { recordActivity, referToFighter } from "../record-activity";
import { findOrderingManager, findTargetFighter } from "./order-participants";

// Tells the manager who gave the order what came of it for the fighter it was aimed at.
export function reportOnFighter(
  gameState: GameState,
  order: ManagerOrder,
  subject: string,
  message: string,
): void {
  recordActivity(gameState, findOrderingManager(gameState, order), {
    kind: "result",
    topic: order.abilityName,
    subject,
    message,
    people: [referToFighter(findTargetFighter(gameState, order))],
  });
}
