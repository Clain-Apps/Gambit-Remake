import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { findDrugSaleReturnWeek } from "@/shared-game-rules/long-jobs";
import { trainingRules } from "@/shared-game-rules/training-rules";
import type { AnnouncedVictoryAttempt } from "@/shared-types/game/win-conditions";
import { listFightersOfManager } from "../find-in-game";
import type { Fighter, GameState, Manager } from "../game-state";
import { listEmployeesOnJob } from "../manager-and-employee-abilities/list-employees-on-job";
import { recordActivity, referToFighter, referToManager } from "../record-activity";

// At the start of each week, the phone says how everything that takes weeks is going, and how long it
// has left. Lawsuits report in remind-of-lawsuits.ts.
export function reportProgress(gameState: GameState): void {
  reportStakeoutsAndHitmen(gameState);
  reportDrugSales(gameState);
  for (const manager of gameState.managers) {
    for (const fighter of listFightersOfManager(gameState, manager.id)) {
      reportRecovery(gameState, manager, fighter);
    }
    for (const attempt of gameState.announcedVictoryAttempts) {
      reportVictoryAttempt(gameState, manager, attempt);
    }
  }
}

function reportStakeoutsAndHitmen(gameState: GameState): void {
  for (const abilityName of ["do-surveillance", "murder-fighter"] as const) {
    for (const { manager, employee, job } of listEmployeesOnJob(gameState, abilityName)) {
      const { targetName } = job.order;
      const weeksLeft = describeWeeks(job.lastWeek - gameState.weekNumber + 1);
      const isStakeout = abilityName === "do-surveillance";
      recordActivity(gameState, manager, {
        kind: "result",
        topic: abilityName,
        subject: `${employee.name}: ${weeksLeft} left`,
        message: isStakeout
          ? `${employee.name} is still watching ${targetName}, with ${job.evidenceFound} ${job.evidenceFound === 1 ? "crime" : "crimes"} caught so far. ${weeksLeft} left, this one included.`
          : `${employee.name} is still following ${targetName}, waiting for a chance. ${weeksLeft} left, this one included.`,
      });
    }
  }
}

function reportDrugSales(gameState: GameState): void {
  const sales = listEmployeesOnJob(gameState, "sell-drugs");
  for (const { manager, employee, job } of sales) {
    const returnWeek = findDrugSaleReturnWeek(job.lastWeek, sales.length);
    const weeksLeft = describeWeeks(returnWeek - gameState.weekNumber + 1);
    recordActivity(gameState, manager, {
      kind: "result",
      topic: "sell-drugs",
      subject: `Selling: ${weeksLeft} left`,
      message: `${employee.name} is out selling drugs, and comes back with the money at the end of week ${returnWeek}. ${sales.length > 1 ? "Other dealers on the streets slow the sales." : ""}`,
    });
  }
}

function reportRecovery(gameState: GameState, manager: Manager, fighter: Fighter): void {
  const { name, exhaustion, injuredUntilWeek, isDead } = fighter;
  if (isDead) return;
  if (exhaustion > 0) {
    const weeks = describeWeeks(Math.ceil(exhaustion / trainingRules.recoveredEachWeek));
    recordActivity(gameState, manager, {
      kind: "result",
      topic: "train-fighter",
      subject: `${name} ${exhaustion}% tired`,
      message: `${name} is ${exhaustion}% exhausted from training, and is fresh again after ${weeks} of rest.`,
      people: [referToFighter(fighter)],
    });
  }
  if (injuredUntilWeek >= gameState.weekNumber) {
    recordActivity(gameState, manager, {
      kind: "result",
      topic: "injury",
      subject: `${name} still injured`,
      message: `${name} is injured until the end of week ${injuredUntilWeek}.`,
      people: [referToFighter(fighter)],
    });
  }
}

function reportVictoryAttempt(
  gameState: GameState,
  manager: Manager,
  { kind, manager: caller, decisionWeek }: AnnouncedVictoryAttempt,
): void {
  const isYours = caller.id === manager.id;
  const label = abilityDefinitions[`${kind}-victory`].label;
  const weeksLeft = decisionWeek - gameState.weekNumber;
  const when = weeksLeft <= 0 ? "this week" : `in ${describeWeeks(weeksLeft)}`;
  const rival = gameState.managers.find(({ id }) => id === caller.id);
  recordActivity(gameState, manager, {
    kind: isYours ? "result" : "warning",
    topic: `${kind}-victory`,
    alert: isYours ? undefined : "victory-attempt",
    subject: `${isYours ? "Your" : `${caller.name}'s`} win: ${when}`,
    message: `${isYours ? "Your" : `${caller.name}'s`} ${label} is decided ${when}.`,
    people: !isYours && rival !== undefined ? [referToManager(rival)] : [],
  });
}

function describeWeeks(numberOfWeeks: number): string {
  return numberOfWeeks === 1 ? "1 week" : `${numberOfWeeks} weeks`;
}
