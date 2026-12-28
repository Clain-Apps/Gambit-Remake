import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import type { AbilityName } from "@/shared-types/game/order";
import { findManager, listFightersOfManager } from "./find-in-game";
import type { GameState, Manager } from "./game-state";
import { identifyProfessional } from "./identify-people";
import { sendVisitorsAway } from "./week-loop/receive-personal-offers";
import { recordActivity } from "./record-activity";

// Takes a manager out of the game for good. Their staff can be hired again, and their fighters are free.
export function dropManager(gameState: GameState, managerId: string): void {
  const manager = findManager(gameState, managerId);
  if (manager === undefined) return;

  sendVisitorsAway(gameState, manager);
  gameState.professionals.push(...manager.employees.map(identifyProfessional));
  for (const fighter of listFightersOfManager(gameState, managerId)) {
    fighter.managerId = null;
    fighter.contract = null;
    fighter.requestedContract = null;
  }
  callOffOrdersAgainst(gameState, managerId);
  callOffLongJobsAgainst(gameState, manager);
  gameState.announcedVictoryAttempts = gameState.announcedVictoryAttempts.filter(
    (attempt) => attempt.manager.id !== managerId,
  );
  callOffLawsuits(gameState, manager);
  gameState.orders = gameState.orders.filter((order) => order.managerId !== managerId);
  gameState.managers = gameState.managers.filter(({ id }) => id !== managerId);
}

// Without either side there is no trial. Somebody who loses their opponent gets the fee back.
function callOffLawsuits(gameState: GameState, { id: managerId, name }: Manager): void {
  const calledOffLawsuits = gameState.lawsuits.filter(({ prosecutorId, accusedId }) =>
    [prosecutorId, accusedId].includes(managerId),
  );
  gameState.lawsuits = gameState.lawsuits.filter((lawsuit) => !calledOffLawsuits.includes(lawsuit));

  for (const { prosecutorId, accusedId } of calledOffLawsuits) {
    if (prosecutorId === managerId) {
      const accused = findManager(gameState, accusedId);
      if (accused === undefined) continue;
      recordActivity(gameState, accused, {
        kind: "result",
        topic: "prosecute-manager",
        subject: "Lawsuit called off",
        message: `${name} has left the game, so the lawsuit against you is off.`,
      });
    } else {
      const prosecutor = findManager(gameState, prosecutorId);
      if (prosecutor === undefined) continue;
      refund(gameState, prosecutor, "prosecute-manager", name);
    }
  }
}

// A stakeout is paid back, unless that happened with this week's orders. A lawsuit is dealt with below.
function callOffLongJobsAgainst(gameState: GameState, { id: managerId, name }: Manager): void {
  for (const manager of gameState.managers) {
    for (const employee of manager.employees) {
      const order = employee.job?.order;
      if (order?.targetId !== managerId) continue;
      employee.job = null;
      if (order.abilityName === "do-surveillance" && order.isResolved) {
        refund(gameState, manager, order.abilityName, name);
      }
    }
  }
}

function callOffOrdersAgainst(gameState: GameState, managerId: string): void {
  const calledOffOrders = gameState.orders.filter(
    ({ targetId, isResolved }) => targetId === managerId && !isResolved,
  );
  gameState.orders = gameState.orders.filter((order) => !calledOffOrders.includes(order));

  for (const order of calledOffOrders) {
    const orderingManager = findManager(gameState, order.managerId);
    if (orderingManager === undefined) continue;
    refund(gameState, orderingManager, order.abilityName, order.targetName);
  }
}

function refund(
  gameState: GameState,
  manager: Manager,
  abilityName: AbilityName,
  targetName: string | null,
): void {
  const { label, moneyCost } = abilityDefinitions[abilityName];
  manager.money += moneyCost;
  recordActivity(gameState, manager, {
    kind: "money",
    topic: abilityName,
    subject: `${label} called off`,
    moneyChange: moneyCost,
    message: `${targetName} has left the game, so you got your $${moneyCost} back.`,
  });
}
