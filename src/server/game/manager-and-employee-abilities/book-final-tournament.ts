import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import type { GameState, ManagerOrder } from "../game-state";
import { identifyManager } from "../identify-manager";
import { recordActivity } from "../record-activity";
import { findOrderingManager } from "./order-participants";

// The tournament itself waits for its own stage, after everything else that was ordered. One is held
// however many managers wanted it, and only the first of them pays.
export function bookFinalTournament(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  if (gameState.tournamentHost === null) {
    gameState.tournamentHost = identifyManager(manager);
    return;
  }
  const { moneyCost } = abilityDefinitions["domination-victory"];
  manager.money += moneyCost;
  recordActivity(gameState, manager, {
    kind: "money",
    subject: "Tournament money back",
    moneyChange: moneyCost,
    message: `${gameState.tournamentHost.name} had already paid for the final tournament, so you got your $${moneyCost} back.`,
  });
}
