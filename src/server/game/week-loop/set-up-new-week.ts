import { dealFighterPortrait } from "../deal-portraits";
import { hearOfFighter } from "../fighter-knowledge";
import { gameSettings } from "../game-settings";
import { createFreshCondition } from "../game-setup/create-fighter";
import type { GameState, Manager } from "../game-state";
import { recordActivity } from "../record-activity";
import { shuffle } from "../shuffle";
import { findJobSeekers } from "./find-job-seekers";

export function setUpNewWeek(gameState: GameState): void {
  gameState.weekNumber += 1;
  gameState.orders = [];
  gameState.preFightNews = [];
  for (const fighter of gameState.fighters) fighter.condition = createFreshCondition();

  // Placeholder matchup: any two living fighters, with no schedule.
  gameState.weekFighters = shuffle(gameState.fighters.filter(({ isDead }) => !isDead)).slice(0, 2);
  for (const fighter of gameState.weekFighters) dealFighterPortrait(gameState, fighter);
  findJobSeekers(gameState);

  for (const manager of gameState.managers) startWeekForManager(gameState, manager);
}

function startWeekForManager(gameState: GameState, manager: Manager): void {
  manager.bet = null;
  manager.watcher = null;
  manager.isInJail = manager.furtherWeeksInJail > 0;
  if (manager.isInJail) {
    manager.furtherWeeksInJail -= 1;
    recordActivity(gameState, manager, {
      kind: "warning",
      subject: "In jail",
      message: "You are in jail this week, so you have no time of your own.",
    });
  }
  manager.actionPoints = manager.isInJail ? 0 : gameSettings.managerActionPoints;
  for (const employee of manager.employees) employee.actionPoints = 1;

  for (const { id } of gameState.weekFighters) hearOfFighter(manager, id);
  for (const { kind, id } of gameState.jobSeekers) {
    if (kind === "fighter") hearOfFighter(manager, id);
  }
}
