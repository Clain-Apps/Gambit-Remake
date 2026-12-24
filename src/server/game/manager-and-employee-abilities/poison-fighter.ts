import { poisonEffectChances } from "@/shared-game-rules/ability-outcomes";
import { pickNumber } from "../chance";
import type { Fighter, GameState, ManagerOrder } from "../game-state";
import { publishFighterNews } from "../publish-news";
import { attemptAttack } from "./attempt-attack";
import { exposeCrimeToWatchers } from "./do-surveillance";
import { killFighter } from "./kill-fighter";
import { findPerformingEmployee, findTargetFighter } from "./order-participants";
import { reportOnFighter } from "./report-on-fighter";

type PoisonEffect = "death" | "hallucination" | "sickness";

export function poisonFighter(gameState: GameState, order: ManagerOrder): void {
  const fighter = findTargetFighter(gameState, order);
  const { performerName } = order;

  exposeCrimeToWatchers(gameState, order, "poison-fighter");
  const skill = findPerformingEmployee(gameState, order)?.skill ?? 0;
  const outcome = attemptAttack("poison-fighter", fighter, skill);

  if (outcome === "stopped-by-guards") {
    reportOnFighter(
      gameState,
      order,
      `${fighter.name} was guarded`,
      `${performerName} failed to poison ${fighter.name}, who was guarded.`,
    );
    publishFighterNews(gameState, "guarded-from-poison", fighter);
    return;
  }
  if (outcome === "failure") {
    reportOnFighter(
      gameState,
      order,
      "Poisoning failed",
      `${performerName} failed to poison ${fighter.name}.`,
    );
    return;
  }

  const effect = pickPoisonEffect();
  if (effect === "death") {
    reportOnFighter(
      gameState,
      order,
      `${fighter.name} died`,
      `${performerName} poisoned ${fighter.name}, who died.`,
    );
    killFighter(gameState, fighter, "died from poison");
    publishFighterNews(gameState, "fighter-died-from-poison", fighter);
    return;
  }
  if (!applyPoison(fighter, effect)) {
    reportOnFighter(
      gameState,
      order,
      `${fighter.name} already ill`,
      `${performerName} poisoned ${fighter.name}, who already had the same symptoms.`,
    );
    return;
  }
  const symptom = effect === "sickness" ? "sick" : "hallucinating";
  reportOnFighter(
    gameState,
    order,
    `${fighter.name} is ${symptom}`,
    `${performerName} poisoned ${fighter.name}, who is now ${symptom}.`,
  );
  publishFighterNews(
    gameState,
    effect === "sickness" ? "fighter-sick" : "fighter-hallucinating",
    fighter,
  );
}

function pickPoisonEffect(): PoisonEffect {
  const severity = pickNumber(0, 100);
  const { death, hallucination } = poisonEffectChances;
  if (severity < death) return "death";
  return severity < death + hallucination ? "hallucination" : "sickness";
}

// False when the fighter already had this effect, which wastes the attempt.
function applyPoison({ condition }: Fighter, effect: "hallucination" | "sickness"): boolean {
  const symptom = effect === "sickness" ? "isSick" : "isHallucinating";
  if (condition[symptom]) return false;
  condition[symptom] = true;
  return true;
}
