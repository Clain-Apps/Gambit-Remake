import type { GameState, ManagerOrder } from "../game-state";
import { publishNews } from "../publish-news";
import { attemptAttack } from "./attempt-attack";
import { exposeCrimeToWatchers } from "./do-surveillance";
import { killFighter } from "./kill-fighter";
import { findPerformingEmployee, findTargetFighter } from "./order-participants";
import { reportOnFighter } from "./report-on-fighter";

export function murderFighter(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  const { performerName } = order;

  exposeCrimeToWatchers(gameState, order, "murder-fighter");
  const skill = findPerformingEmployee(gameState, order)?.skill ?? 0;

  switch (attemptAttack("murder-fighter", fighter, skill)) {
    case "success":
      reportOnFighter(
        gameState,
        order,
        `${fighter.name} murdered`,
        `${performerName} murdered ${fighter.name}.`,
      );
      killFighter(gameState, fighter, "was murdered");
      publishNews(gameState, `${fighter.name} found dead!`, `${fighter.name} was murdered.`);
      break;
    case "stopped-by-guards":
      reportOnFighter(
        gameState,
        order,
        `${fighter.name} was guarded`,
        `${performerName} failed to murder ${fighter.name}, who was guarded.`,
      );
      publishNews(
        gameState,
        `${fighter.name} guarded from assailant!`,
        `Guards protected ${fighter.name} from an attempted murder.`,
      );
      break;
    case "failure":
      reportOnFighter(
        gameState,
        order,
        "Murder failed",
        `${performerName} failed to murder ${fighter.name}.`,
      );
  }
}
