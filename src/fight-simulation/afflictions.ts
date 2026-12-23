import type { ActivityName, FightingFighter } from "./fight-state";
import { startStages } from "./perform-action";
import type { Chance } from "./seeded-chance";

// Injured, sick and hallucinating fighters visibly suffer for it. Chances are per second, so they
// do not depend on how often a fighter makes decisions.
const chanceOfBeingSickPerSecond = 0.1;
const chanceOfSeeingThingsPerSecond = 0.07;
const chanceOfFlinching = 0.3;
const millisecondsBetweenBeingSick = 5000;
const hallucinationMilliseconds = 4000;

const activitiesSicknessCanInterrupt = ["deciding", "move", "watch", "recover", "defend"];

export function sufferAfflictions(
  fighter: FightingFighter,
  now: number,
  milliseconds: number,
  chance: Chance,
): void {
  const { condition, activity } = fighter;
  const seconds = milliseconds / 1000;
  if (
    condition.isSick &&
    now - fighter.lastBeingSickAt > millisecondsBetweenBeingSick &&
    activitiesSicknessCanInterrupt.includes(activity.name) &&
    chance.happens(chanceOfBeingSickPerSecond * seconds)
  ) {
    fighter.lastBeingSickAt = now;
    startStages(fighter, "be-sick", now, [{ pose: "being-sick", milliseconds: 1000 }]);
  }
  if (
    condition.isHallucinating &&
    now > fighter.hallucinationEndsAt &&
    chance.happens(chanceOfSeeingThingsPerSecond * seconds)
  ) {
    fighter.hallucinationEndsAt = now + hallucinationMilliseconds;
  }
}

// An injury hurts most just after an exchange.
export function flinchIfInjured(
  fighter: FightingFighter,
  finishedActivity: ActivityName,
  now: number,
  chance: Chance,
): void {
  const isAfterExchange = finishedActivity === "take-hit" || finishedActivity === "attack";
  if (!fighter.condition.isInjured || !isAfterExchange || now < fighter.rampageEndsAt) return;
  if (!chance.happens(chanceOfFlinching)) return;
  startStages(fighter, "flinch", now, [{ pose: "flinching", milliseconds: 600 }]);
}
