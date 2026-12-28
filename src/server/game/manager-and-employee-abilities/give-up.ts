import type { GameState, ManagerOrder } from "../game-state";
import { publishManagerNews } from "../publish-news";
import { recordActivity } from "../record-activity";
import { findOrderingManager } from "./order-participants";

export function giveUp(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  manager.hasGivenUp = true;
  for (const employee of manager.employees) employee.job = null;
  gameState.announcedVictoryAttempts = gameState.announcedVictoryAttempts.filter(
    (attempt) => attempt.manager.id !== manager.id,
  );
  recordActivity(gameState, manager, {
    kind: "warning",
    topic: "give-up",
    subject: "You gave up",
    message: "You have given up. You can keep watching.",
  });
  publishManagerNews(
    gameState,
    "manager-retired",
    `${manager.name} retires`,
    `${manager.name} is out of money, and has closed the gym and walked away from the fight business.`,
  );
}
