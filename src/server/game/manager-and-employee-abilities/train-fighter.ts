import {
  calculateTrainingProgress,
  trainingProgressPerGain,
} from "@/shared-game-rules/ability-outcomes";
import { chooseBodyForStats } from "@/shared-game-rules/fighter-physique";
import {
  addTrainingExhaustion,
  calculateTrainingInjuryChance,
  trainingRules,
} from "@/shared-game-rules/training-rules";
import { happensWithPercentage, pickWholeNumber } from "../chance";
import { isInThisWeeksFight } from "../find-in-game";
import type { Fighter, GameState, ManagerOrder } from "../game-state";
import { publishFighterNews } from "../publish-news";
import { findPerformingEmployee, findTargetFighter } from "./order-participants";
import { reportOnFighter } from "./report-on-fighter";

export function trainFighter(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  if (fighter.condition.isInjured) {
    reportOnFighter(
      gameState,
      order,
      "Training called off",
      `${fighter.name} is injured, so there was no training.`,
    );
    return;
  }

  const injuryChance = calculateTrainingInjuryChance(fighter.exhaustion);
  fighter.exhaustion = addTrainingExhaustion(fighter.exhaustion);
  if (happensWithPercentage(injuryChance)) {
    hurtInTraining(gameState, order, fighter);
    return;
  }

  fighter.trainingProgress += calculateTrainingProgress(
    findPerformingEmployee(gameState, order)?.skill ?? null,
  );
  const gains = turnProgressIntoStats(fighter);
  // A changed body shows, to every player.
  fighter.portrait = { ...fighter.portrait, body: chooseBodyForStats(fighter) };

  reportOnFighter(
    gameState,
    order,
    `${fighter.name} trained`,
    `${
      gains.length > 0
        ? `Training paid off: ${fighter.name}'s ${gains.join(" and ")}.`
        : `${fighter.name} trained, but needs more before strength or fitness goes up.`
    } They are now ${fighter.exhaustion}% exhausted.`,
  );
  if (gains.length > 0 && isInThisWeeksFight(gameState, fighter.id)) {
    publishFighterNews(gameState, "fighter-trained", fighter);
  }
}

function turnProgressIntoStats(fighter: Fighter): string[] {
  const gains: string[] = [];
  while (fighter.trainingProgress >= trainingProgressPerGain) {
    fighter.trainingProgress -= trainingProgressPerGain;
    const stat = pickWholeNumber(0, 1) === 0 ? "strength" : "fitness";
    fighter[stat] += 1;
    gains.push(`${stat} went up by 1`);
  }
  return gains;
}

function hurtInTraining(gameState: GameState, order: ManagerOrder, fighter: Fighter): void {
  fighter.condition.isInjured = true;
  fighter.injuredUntilWeek = gameState.weekNumber + trainingRules.furtherWeeksInjured;
  reportOnFighter(
    gameState,
    order,
    `${fighter.name} hurt in training`,
    `${fighter.name} was hurt in training, gained nothing, and is injured until the end of week ${fighter.injuredUntilWeek}.`,
  );
  if (isInThisWeeksFight(gameState, fighter.id)) {
    publishFighterNews(gameState, "fighter-hurt-in-training", fighter);
  }
}
