import { calculateDrugIncome } from "@/shared-game-rules/ability-outcomes";
import { findDrugSaleReturnWeek } from "@/shared-game-rules/long-jobs";
import type { GameState } from "../game-state";
import { recordActivity } from "../record-activity";
import { exposeCrimeToWatchers } from "./do-surveillance";
import { listEmployeesOnJob } from "./list-employees-on-job";

// This week's part of every drug sale, the first week included. Selling is a crime in each of them.
export function carryOnDrugSales(gameState: GameState): void {
  const sales = listEmployeesOnJob(gameState, "sell-drugs");
  for (const { manager, employee, job } of sales) {
    exposeCrimeToWatchers(gameState, { ...job.order, managerId: manager.id }, "sell-drugs");
    if (gameState.weekNumber < findDrugSaleReturnWeek(job.lastWeek, sales.length)) continue;

    employee.job = null;
    const income = calculateDrugIncome(employee.skill);
    manager.money += income;
    recordActivity(gameState, manager, {
      kind: "money",
      topic: "sell-drugs",
      subject: "Drug sales",
      moneyChange: income,
      message: `${employee.name} is back, and made $${income} selling drugs.`,
    });
  }
}
