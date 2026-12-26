import { findLastWeekOfWork, listContractExtensions } from "@/shared-game-rules/long-jobs";
import type { GameState, Manager, ManagerOrder } from "../game-state";

// Keeps everybody the order needs under contract until it is over. It has already been paid for, so
// those weeks cost no more wages.
export function extendContractsForOrder(manager: Manager, order: ManagerOrder): void {
  const extensions = listContractExtensions(
    manager.employees,
    order.abilityName,
    order.performerId,
  );
  for (const { employeeId, furtherWeeks } of extensions) {
    const contract = manager.employees.find(({ id }) => id === employeeId)?.contract;
    if (contract === undefined) continue;
    contract.weeksRemaining += furtherWeeks;
    contract.weeksPaidAhead = (contract.weeksPaidAhead ?? 0) + furtherWeeks;
  }
}

// Does nothing for an ability that is over within the week.
export function startLongJob(gameState: GameState, manager: Manager, order: ManagerOrder): void {
  const lastWeek = findLastWeekOfWork(order.abilityName, gameState.weekNumber);
  const employee = manager.employees.find(({ id }) => id === order.performerId);
  if (lastWeek === undefined || employee === undefined) return;
  employee.job = { order, lastWeek, evidenceFound: 0 };
}
