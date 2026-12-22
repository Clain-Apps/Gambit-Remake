import type { GameState, ManagerOrder } from "../game-state";
import { publishNews } from "../publish-news";
import { recordActivity, referToFighter } from "../record-activity";
import { attemptAttack } from "./attack-chance";
import { exposeCrimeToWatchers } from "./do-surveillance";
import { killFighter } from "./fighter-death";
import {
  findOrderingManager,
  findPerformingEmployee,
  findTargetFighter,
} from "./order-participants";

const baseChance = 65;

export function murderFighter(gameState: GameState, order: ManagerOrder): void {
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

  exposeCrimeToWatchers(gameState, { ...order, abilityName: "murder-fighter" });
  const skill = findPerformingEmployee(gameState, order)?.skill ?? 0;

  switch (attemptAttack(fighter, skill, baseChance)) {
    case "success":
      report(`${fighter.name} murdered`, `${performerName} murdered ${fighter.name}.`);
      killFighter(gameState, fighter, "was murdered");
      publishNews(gameState, `${fighter.name} found dead!`, `${fighter.name} was murdered.`);
      break;
    case "stopped-by-guards":
      report(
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
      report("Murder failed", `${performerName} failed to murder ${fighter.name}.`);
  }
}
