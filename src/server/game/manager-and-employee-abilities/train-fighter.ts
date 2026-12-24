import {
  calculateTrainingProgress,
  trainingProgressPerGain,
} from "@/shared-game-rules/ability-outcomes";
import { chooseFighterLook } from "@/shared-game-rules/fighter-physique";
import { pickWholeNumber } from "../chance";
import { isInThisWeeksFight } from "../find-in-game";
import type { GameState, ManagerOrder } from "../game-state";
import { publishFighterNews } from "../publish-news";
import { findPerformingEmployee, findTargetFighter } from "./order-participants";
import { reportOnFighter } from "./report-on-fighter";

export function trainFighter(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  fighter.trainingProgress += calculateTrainingProgress(
    findPerformingEmployee(gameState, order)?.skill ?? null,
  );

  const gains: string[] = [];
  while (fighter.trainingProgress >= trainingProgressPerGain) {
    fighter.trainingProgress -= trainingProgressPerGain;
    const stat = pickWholeNumber(0, 1) === 0 ? "strength" : "fitness";
    fighter[stat] += 1;
    gains.push(`${stat} went up by 1`);
  }
  // A changed body shows, to every player.
  Object.assign(fighter, chooseFighterLook(fighter.portrait, fighter));

  reportOnFighter(
    gameState,
    order,
    `${fighter.name} trained`,
    gains.length > 0
      ? `Training paid off: ${fighter.name}'s ${gains.join(" and ")}.`
      : `${fighter.name} trained, but needs more before strength or fitness goes up.`,
  );
  if (gains.length > 0 && isInThisWeeksFight(gameState, fighter.id)) {
    publishFighterNews(gameState, "fighter-trained", fighter);
  }
}
