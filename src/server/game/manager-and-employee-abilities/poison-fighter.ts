import { poisonEffectChances } from "@/shared-game-rules/ability-outcomes";
import { pickNumber } from "../chance";
import type { Fighter, GameState, ManagerOrder } from "../game-state";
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

type PoisonEffect = "death" | "hallucination" | "sickness";

export function poisonFighter(gameState: GameState, order: ManagerOrder): void {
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

  exposeCrimeToWatchers(gameState, { ...order, abilityName: "poison-fighter" });
  const skill = findPerformingEmployee(gameState, order)?.skill ?? 0;
  const outcome = attemptAttack("poison-fighter", fighter, skill);

  if (outcome === "stopped-by-guards") {
    report(
      `${fighter.name} was guarded`,
      `${performerName} failed to poison ${fighter.name}, who was guarded.`,
    );
    publishNews(
      gameState,
      `${fighter.name} guarded from assailant!`,
      `Guards stopped somebody trying to poison ${fighter.name}.`,
    );
    return;
  }
  if (outcome === "failure") {
    report("Poisoning failed", `${performerName} failed to poison ${fighter.name}.`);
    return;
  }

  const effect = pickPoisonEffect();
  if (effect === "death") {
    report(`${fighter.name} died`, `${performerName} poisoned ${fighter.name}, who died.`);
    killFighter(gameState, fighter, "died from poison");
    publishNews(gameState, `${fighter.name} dead!`, `${fighter.name} died from poisoning.`);
    return;
  }
  if (!applyPoison(fighter, effect)) {
    report(
      `${fighter.name} already ill`,
      `${performerName} poisoned ${fighter.name}, who already had the same symptoms.`,
    );
    return;
  }
  const symptom = effect === "sickness" ? "sick" : "hallucinating";
  report(
    `${fighter.name} is ${symptom}`,
    `${performerName} poisoned ${fighter.name}, who is now ${symptom}.`,
  );
  publishNews(
    gameState,
    `${fighter.name} ${symptom}!`,
    `${fighter.name} is ${symptom}. Poisoning is suspected.`,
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
