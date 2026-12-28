import { recoverFromExhaustion } from "@/shared-game-rules/training-rules";
import { hearOfFighter } from "../fighter-knowledge";
import { gameSettings } from "../game-settings";
import { createFreshCondition } from "../game-setup/create-fighter";
import type { GameState, Manager } from "../game-state";
import { recordActivity } from "../record-activity";
import { findJobSeekers } from "./find-job-seekers";
import { announceBattleRoyale } from "./plan-battle-royales";
import { receivePersonalOffers } from "./receive-personal-offers";
import { remindOfLawsuits } from "./remind-of-lawsuits";
import { reportProgress } from "./report-progress";
import { startThisWeeksFight } from "./schedule-fights";

export function setUpNewWeek(gameState: GameState): void {
  gameState.weekNumber += 1;
  gameState.orders = [];
  gameState.preFightNews = [];
  gameState.victoryAttempts = [];
  gameState.tournamentHost = null;
  for (const fighter of gameState.fighters) {
    fighter.exhaustion = recoverFromExhaustion(fighter.exhaustion);
    fighter.condition = createFreshCondition(fighter.injuredUntilWeek >= gameState.weekNumber);
  }

  startThisWeeksFight(gameState);
  announceBattleRoyale(gameState);
  receivePersonalOffers(gameState);
  findJobSeekers(gameState);
  remindOfLawsuits(gameState);
  reportProgress(gameState);

  for (const manager of gameState.managers) startWeekForManager(gameState, manager);
}

function startWeekForManager(gameState: GameState, manager: Manager): void {
  manager.bet = null;
  manager.watchers = [];
  manager.isInJail = manager.furtherWeeksInJail > 0;
  if (manager.isInJail) {
    manager.furtherWeeksInJail -= 1;
    manager.record.weeksInJail += 1;
    recordActivity(gameState, manager, {
      kind: "warning",
      topic: "jail",
      subject: "In jail",
      message: "You are in jail this week, so you have no time of your own.",
    });
  }
  manager.actionPoints = manager.isInJail ? 0 : gameSettings.managerActionPoints;
  for (const employee of manager.employees) employee.actionPoints = employee.job === null ? 1 : 0;

  const scheduledFighters = gameState.upcomingFights.flatMap(({ fighters }) => fighters);
  for (const { id } of [...gameState.weekFighters, ...scheduledFighters]) {
    hearOfFighter(manager, id);
  }
  for (const { kind, id } of gameState.jobSeekers) {
    if (kind === "fighter") hearOfFighter(manager, id);
  }
}
