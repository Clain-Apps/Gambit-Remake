import { overdoseChances } from "@/shared-game-rules/ability-outcomes";
import { happensWithPercentage } from "../chance";
import type { GameState, ManagerOrder } from "../game-state";
import { publishNews } from "../publish-news";
import { exposeCrimeToWatchers } from "./do-surveillance";
import { killFighter } from "./kill-fighter";
import { findTargetFighter } from "./order-participants";
import { reportOnFighter } from "./report-on-fighter";

export function dopeFighter(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  exposeCrimeToWatchers(gameState, order, "dope-fighter");

  const isOverdose = happensWithPercentage(
    fighter.condition.isDoped ? overdoseChances.whenAlreadyDoped : overdoseChances.ordinary,
  );
  if (isOverdose) {
    reportOnFighter(
      gameState,
      order,
      `${fighter.name} overdosed`,
      `${fighter.name} died of an overdose after you doped them.`,
    );
    killFighter(gameState, fighter, "died of an overdose");
    publishNews(gameState, `${fighter.name} dead!`, `${fighter.name} died of a drug overdose.`);
    return;
  }

  fighter.condition.isDoped = true;
  fighter.aggression += 1;
  reportOnFighter(
    gameState,
    order,
    `${fighter.name} doped`,
    `${fighter.name} is doped for this week's fight, and is more aggressive for good.`,
  );
  publishNews(
    gameState,
    `${fighter.name} suspected of doping!`,
    `${fighter.name} has gained massive size in a very short time.`,
  );
}
