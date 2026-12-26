import type { GameState, ManagerOrder } from "../game-state";
import { publishFighterNews } from "../publish-news";
import { attemptAttack } from "./attempt-attack";
import { exposeCrimeToWatchers } from "./do-surveillance";
import { findPerformingEmployee, findTargetFighter } from "./order-participants";
import { reportOnFighter } from "./report-on-fighter";

export function assaultFighter(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  const { performerName } = order;

  if (fighter.condition.isInjured) {
    reportOnFighter(
      gameState,
      order,
      `${fighter.name} already hurt`,
      `${fighter.name} was already injured when ${performerName} got there.`,
    );
    return;
  }

  exposeCrimeToWatchers(gameState, order, "assault-fighter");
  const skill = findPerformingEmployee(gameState, order)?.skill ?? 0;

  switch (attemptAttack("assault-fighter", fighter, skill)) {
    case "success":
      fighter.condition.isInjured = true;
      fighter.condition.wasAssaulted = true;
      reportOnFighter(
        gameState,
        order,
        `${fighter.name} injured`,
        `${performerName} assaulted ${fighter.name}, who goes into the fight injured.`,
      );
      publishFighterNews(gameState, "fighter-assaulted", fighter);
      break;
    case "stopped-by-guards":
      reportOnFighter(
        gameState,
        order,
        `${fighter.name} was guarded`,
        `${performerName} failed to assault ${fighter.name}, who was guarded.`,
      );
      publishFighterNews(gameState, "guarded-from-assault", fighter);
      break;
    case "failure":
      reportOnFighter(
        gameState,
        order,
        "Assault failed",
        `${performerName} failed to assault ${fighter.name}.`,
      );
  }
}
