import type { GameState } from "../game-state";
import { resolveWaitingOrders } from "../manager-and-employee-abilities/resolve-orders";

export function resolveOrdersBeforeFight(gameState: GameState): void {
  resolveWaitingOrders(gameState, "before-fight");
}

export function resolveOrdersAtEndOfWeek(gameState: GameState): void {
  resolveWaitingOrders(gameState, "end-of-week");
}
