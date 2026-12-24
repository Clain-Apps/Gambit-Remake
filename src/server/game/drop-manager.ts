import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { findManager, listFightersOfManager } from "./find-in-game";
import type { GameState } from "./game-state";
import { identifyProfessional } from "./identify-people";
import { recordActivity } from "./record-activity";

// Takes a manager out of the game for good. Their staff can be hired again, and their fighters are free.
export function dropManager(gameState: GameState, managerId: string): void {
  const manager = findManager(gameState, managerId);
  if (manager === undefined) return;

  gameState.professionals.push(...manager.employees.map(identifyProfessional));
  for (const fighter of listFightersOfManager(gameState, managerId)) {
    fighter.managerId = null;
    fighter.contract = null;
    fighter.requestedContract = null;
  }
  callOffOrdersAgainst(gameState, managerId);
  gameState.orders = gameState.orders.filter((order) => order.managerId !== managerId);
  gameState.managers = gameState.managers.filter(({ id }) => id !== managerId);
}

function callOffOrdersAgainst(gameState: GameState, managerId: string): void {
  const calledOffOrders = gameState.orders.filter(
    ({ targetId, isResolved }) => targetId === managerId && !isResolved,
  );
  gameState.orders = gameState.orders.filter((order) => !calledOffOrders.includes(order));

  for (const order of calledOffOrders) {
    const orderingManager = findManager(gameState, order.managerId);
    if (orderingManager === undefined) continue;
    const { label, moneyCost } = abilityDefinitions[order.abilityName];
    orderingManager.money += moneyCost;
    recordActivity(gameState, orderingManager, {
      kind: "money",
      subject: `${label} called off`,
      moneyChange: moneyCost,
      message: `${order.targetName} has left the game, so you got your $${moneyCost} back.`,
    });
  }
}
