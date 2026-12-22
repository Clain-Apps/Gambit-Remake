import type { GameState, ManagerOrder } from "../game-state";
import { publishNews } from "../publish-news";
import { recordActivity } from "../record-activity";
import { findOrderingManager } from "./order-participants";

export function giveUp(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  manager.hasGivenUp = true;
  recordActivity(gameState, manager, {
    kind: "warning",
    subject: "You gave up",
    message: "You have given up. You can keep watching.",
  });
  publishNews(
    gameState,
    `${manager.name} retired!`,
    `${manager.name} has no money and has given up.`,
  );
}
