import type { GameState, ManagerOrder } from "../game-state";
import { publishNews } from "../publish-news";
import { recordActivity, referToFighter } from "../record-activity";
import { attemptAttack } from "./attack-chance";
import { exposeCrimeToWatchers } from "./do-surveillance";
import {
  findOrderingManager,
  findPerformingEmployee,
  findTargetFighter,
} from "./order-participants";

const baseChance = 75;

export function assaultFighter(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  const { performerName } = order;

  function report(subject: string, message: string): void {
    recordActivity(gameState, findOrderingManager(gameState, order), {
      kind: "result",
      subject,
      message,
      people: [referToFighter(fighter)],
    });
  }

  if (fighter.condition.isInjured) {
    report(
      `${fighter.name} already hurt`,
      `${fighter.name} was already injured when ${performerName} got there.`,
    );
    return;
  }

  exposeCrimeToWatchers(gameState, { ...order, abilityName: "assault-fighter" });
  const skill = findPerformingEmployee(gameState, order)?.skill ?? 0;

  switch (attemptAttack(fighter, skill, baseChance)) {
    case "success":
      fighter.condition.isInjured = true;
      report(
        `${fighter.name} injured`,
        `${performerName} assaulted ${fighter.name}, who goes into the fight injured.`,
      );
      publishNews(gameState, `${fighter.name} assaulted!`, `${fighter.name} has been injured.`);
      break;
    case "stopped-by-guards":
      report(
        `${fighter.name} was guarded`,
        `${performerName} failed to assault ${fighter.name}, who was guarded.`,
      );
      publishNews(
        gameState,
        `${fighter.name} guarded from assailant!`,
        `Guards protected ${fighter.name} from an attempted assault.`,
      );
      break;
    case "failure":
      report("Assault failed", `${performerName} failed to assault ${fighter.name}.`);
  }
}
