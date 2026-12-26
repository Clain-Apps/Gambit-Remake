import type { GameState } from "../game-state";
import { decideVictoryAttempts } from "../manager-and-employee-abilities/attempt-victory";
import { resolveWaitingOrders } from "../manager-and-employee-abilities/resolve-orders";

export function resolveOrdersBeforeFight(gameState: GameState): void {
  resolveWaitingOrders(gameState, "before-fight");
  decideVictoryAttempts(gameState);
}

export function resolveOrdersAtEndOfWeek(gameState: GameState): void {
  resolveWaitingOrders(gameState, "end-of-week");
}
