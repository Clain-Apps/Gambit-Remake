import { calculateDrugIncome } from "@/shared-game-rules/ability-outcomes";
import type { GameState, ManagerOrder } from "../game-state";
import { recordActivity } from "../record-activity";
import { exposeCrimeToWatchers } from "./do-surveillance";
import { findOrderingManager, findPerformingEmployee } from "./order-participants";

export function sellDrugs(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  exposeCrimeToWatchers(gameState, { ...order, abilityName: "sell-drugs" });

  const numberOfSellers = gameState.orders.filter(
    ({ abilityName }) => abilityName === "sell-drugs",
  ).length;
  const skill = findPerformingEmployee(gameState, order)?.skill ?? 0;
  const income = calculateDrugIncome(skill, numberOfSellers);

  manager.money += income;
  recordActivity(gameState, manager, {
    kind: "money",
    subject: "Drug sales",
    moneyChange: income,
    message: `${order.performerName} made $${income} selling drugs.`,
  });
}
