import { weeksPerPointLost } from "@/shared-game-rules/publicity-rules";
import { findManager, listFightersOfManager } from "../find-in-game";
import { rememberFormerFighter } from "../fighter-knowledge";
import type { GameState, Manager } from "../game-state";
import { identifyProfessional } from "../identify-people";
import { recordActivity, referToFighter, referToProfessional } from "../record-activity";
import { decideFighterTerms } from "./find-job-seekers";
import { updateLoan } from "./update-loan";

// The order matters: somebody whose contract has run out leaves before wages are paid, and somebody
// hired this week is paid at once, so a contract of some weeks costs exactly that many payments.
export function runEndOfWeekUpdates(gameState: GameState): void {
  for (const manager of gameState.managers) {
    releaseExpiredContracts(gameState, manager);
    countDownContracts(gameState, manager);
    payWages(gameState, manager);
    updateLoan(gameState, manager);
  }
  fadePublicity(gameState);
}

// Everybody who has not been promoted for a while is slowly forgotten.
function fadePublicity(gameState: GameState): void {
  for (const fighter of gameState.fighters) {
    const { name, publicity, publicityFadesAfterWeek, managerId, isDead } = fighter;
    if (isDead || publicity === 0 || gameState.weekNumber < publicityFadesAfterWeek) continue;
    fighter.publicity -= 1;
    fighter.publicityFadesAfterWeek = gameState.weekNumber + weeksPerPointLost;
    const manager = findManager(gameState, managerId);
    if (manager === undefined) continue;
    recordActivity(gameState, manager, {
      kind: "result",
      subject: `${name} less famous`,
      message: `${name} has not been promoted for ${weeksPerPointLost} weeks, so their publicity went down by 1, to ${fighter.publicity}.`,
      people: [referToFighter(fighter)],
    });
  }
}

function releaseExpiredContracts(gameState: GameState, manager: Manager): void {
  const leavingEmployees = manager.employees.filter(
    ({ contract }) => contract.weeksRemaining === 0,
  );
  manager.employees = manager.employees.filter((employee) => !leavingEmployees.includes(employee));
  for (const employee of leavingEmployees) {
    const { name, profession } = employee;
    gameState.professionals.push(identifyProfessional(employee));
    recordActivity(gameState, manager, {
      kind: "result",
      subject: `${name} left`,
      message: `${profession} ${name}'s contract ended and they have left.`,
    });
  }

  for (const fighter of listFightersOfManager(gameState, manager.id)) {
    if (fighter.contract?.weeksRemaining !== 0) continue;
    rememberFormerFighter(gameState, manager, fighter);
    fighter.managerId = null;
    fighter.contract = null;
    fighter.requestedContract = null;
    recordActivity(gameState, manager, {
      kind: "result",
      subject: `${fighter.name} left`,
      message: `Your fighter ${fighter.name}'s contract ended and they have left.`,
      people: [referToFighter(fighter)],
    });
  }
}

function countDownContracts(gameState: GameState, manager: Manager): void {
  for (const employee of manager.employees) {
    employee.contract.weeksRemaining -= 1;
    if (employee.contract.weeksRemaining > 0) continue;
    recordActivity(gameState, manager, {
      kind: "warning",
      subject: `${employee.name}: final week`,
      alert: "contract-ending",
      message: `Next week is the last for ${employee.profession} ${employee.name}.`,
      people: [referToProfessional(employee)],
    });
  }
  for (const fighter of listFightersOfManager(gameState, manager.id)) {
    if (fighter.contract === null) continue;
    fighter.contract.weeksRemaining -= 1;
    if (fighter.contract.weeksRemaining > 0) continue;
    fighter.requestedContract = decideFighterTerms(fighter);
    recordActivity(gameState, manager, {
      kind: "warning",
      subject: `${fighter.name}: final week`,
      alert: "contract-ending",
      message: `Next week is the last for your fighter ${fighter.name}. Offer a new contract then to keep them.`,
      people: [referToFighter(fighter)],
    });
  }
}

function payWages(gameState: GameState, manager: Manager): void {
  const people = [...manager.employees, ...listFightersOfManager(gameState, manager.id)];
  const wages = people.reduce((total, { contract }) => total + (contract?.weeklyPay ?? 0), 0);
  if (wages === 0) return;
  manager.money -= wages;
  recordActivity(gameState, manager, {
    kind: "money",
    subject: "Wages",
    moneyChange: -wages,
    message: `Paid $${wages} in wages: ${people.map(({ name, contract }) => `${name} $${contract?.weeklyPay}`).join(", ")}. You have $${manager.money}.`,
  });
}
