import type { GameState, ManagerOrder } from "../game-state";
import { recordActivity } from "../record-activity";
import { exposeCrimeToWatchers } from "./do-surveillance";
import { findOrderingManager, findPerformingEmployee } from "./order-participants";

const baseIncome = 251;
const incomePerSkill = 200;
const incomeLostPerSeller = 50;

export function sellDrugs(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  exposeCrimeToWatchers(gameState, { ...order, abilityName: "sell-drugs" });

  const numberOfSellers = gameState.orders.filter(
    ({ abilityName }) => abilityName === "sell-drugs",
  ).length;
  const skill = findPerformingEmployee(gameState, order)?.skill ?? 0;
  const income = baseIncome + incomePerSkill * skill - incomeLostPerSeller * numberOfSellers;

  manager.money += income;
  recordActivity(gameState, manager, {
    kind: "money",
    subject: "Drug sales",
    moneyChange: income,
    message: `${order.performerName} made $${income} selling drugs.`,
  });
}
