import { overdoseChances } from "@/shared-game-rules/ability-outcomes";
import type { GameState, ManagerOrder } from "../game-state";
import { happensWithPercentage } from "../chance";
import { publishNews } from "../publish-news";
import { recordActivity, referToFighter } from "../record-activity";
import { exposeCrimeToWatchers } from "./do-surveillance";
import { killFighter } from "./fighter-death";
import { findOrderingManager, findTargetFighter } from "./order-participants";

export function dopeFighter(gameState: GameState, order: ManagerOrder): void {
  const manager = findOrderingManager(gameState, order);
  const fighter = findTargetFighter(gameState, order);
  exposeCrimeToWatchers(gameState, { ...order, abilityName: "dope-fighter" });

  const isOverdose = happensWithPercentage(
    fighter.condition.isDoped ? overdoseChances.whenAlreadyDoped : overdoseChances.ordinary,
  );
  if (isOverdose) {
    recordActivity(gameState, manager, {
      kind: "result",
      subject: `${fighter.name} overdosed`,
      message: `${fighter.name} died of an overdose after you doped them.`,
      people: [referToFighter(fighter)],
    });
    killFighter(gameState, fighter, "died of an overdose");
    publishNews(gameState, `${fighter.name} dead!`, `${fighter.name} died of a drug overdose.`);
    return;
  }

  fighter.condition.isDoped = true;
  fighter.aggression += 1;
  recordActivity(gameState, manager, {
    kind: "result",
    subject: `${fighter.name} doped`,
    message: `${fighter.name} is doped for this week's fight, and is more aggressive for good.`,
    people: [referToFighter(fighter)],
  });
  publishNews(
    gameState,
    `${fighter.name} suspected of doping!`,
    `${fighter.name} has gained massive size in a very short time.`,
  );
}
