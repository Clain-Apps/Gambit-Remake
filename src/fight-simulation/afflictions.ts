import { measureDistance } from "./arena";
import { readCapabilities } from "./fighter-capabilities";
import {
  listStandingFighters,
  type ActivityName,
  type FightingFighter,
  type FightState,
} from "./fight-state";
import { closeRangeDistance } from "./fighter-reach";
import { startStages } from "./perform-action";
import type { Chance } from "./seeded-chance";

// Injured, sick and hallucinating fighters visibly suffer for it. Chances are per second, so they
// do not depend on how often a fighter makes decisions.
const chanceOfBeingSickPerSecond = 0.1;
const chanceOfSeeingThingsPerSecond = 0.07;
const chanceOfFlinching = 0.3;
const flinchMilliseconds = 900;
const millisecondsBetweenBeingSick = 8000;
// How long they know it is coming, how much of that goes on realising it, and how long it lasts.
const sickWarningMilliseconds = { shortest: 1000, longest: 3000 };
const realisingMilliseconds = 600;
const vomitingMilliseconds = 2500;
const hallucinationMilliseconds = 5000;

// One turn of the animation of holding their head.
const stareMilliseconds = 2400;

const activitiesAfflictionsCanInterrupt = ["deciding", "move", "watch", "recover", "defend"];

export function sufferAfflictions(
  fighter: FightingFighter,
  state: FightState,
  milliseconds: number,
): void {
  const { now, chance } = state;
  const { condition, activity } = fighter;
  const seconds = milliseconds / 1000;
  // Nothing puts it off, whatever they are doing when it comes.
  if (fighter.vomitsAt !== null && now >= fighter.vomitsAt) {
    fighter.vomitsAt = null;
    fighter.isGettingClear = false;
    fighter.lastBeingSickAt = now;
    startStages(fighter, "be-sick", now, [
      { pose: "being-sick", milliseconds: vomitingMilliseconds },
    ]);
  } else if (
    condition.isSick &&
    fighter.vomitsAt === null &&
    now - fighter.lastBeingSickAt > millisecondsBetweenBeingSick &&
    activitiesAfflictionsCanInterrupt.includes(activity.name) &&
    chance.happens(chanceOfBeingSickPerSecond * seconds)
  ) {
    const { shortest, longest } = sickWarningMilliseconds;
    fighter.vomitsAt = now + chance.pickNumber(shortest, longest);
    fighter.isGettingClear = chance.happens(readCapabilities(fighter, now).judgement);
    fighter.plan.reconsiderAt = now;
    startStages(fighter, "feel-sick", now, [
      { pose: "feeling-sick", milliseconds: realisingMilliseconds },
    ]);
  }
  if (
    condition.isHallucinating &&
    now > fighter.hallucinationEndsAt &&
    chance.happens(chanceOfSeeingThingsPerSecond * seconds)
  ) {
    fighter.hallucinationEndsAt = now + hallucinationMilliseconds;
    stopAndStare(fighter, state);
  }
}

// Seeing things for the first moment stops them in their tracks, unless somebody is right there.
function stopAndStare(fighter: FightingFighter, state: FightState): void {
  if (!activitiesAfflictionsCanInterrupt.includes(fighter.activity.name)) return;
  const isCrowded = listStandingFighters(state).some(
    (other) =>
      other !== fighter && measureDistance(fighter.position, other.position) < closeRangeDistance,
  );
  if (isCrowded) return;
  startStages(fighter, "daze", state.now, [{ pose: "stunned", milliseconds: stareMilliseconds }]);
}

// An injury hurts most when a blow lands on it.
export function flinchIfInjured(
  fighter: FightingFighter,
  finishedActivity: ActivityName,
  now: number,
  chance: Chance,
): void {
  const isAfterHit = finishedActivity === "take-hit";
  if (!fighter.condition.isInjured || !isAfterHit || now < fighter.rampageEndsAt) return;
  if (!chance.happens(chanceOfFlinching)) return;
  startStages(fighter, "flinch", now, [{ pose: "flinching", milliseconds: flinchMilliseconds }]);
  backAwayFromPain(fighter);
}

// Slowly, facing whoever did it: they want out of reach, but cannot run.
function backAwayFromPain(fighter: FightingFighter): void {
  const opponents = [...fighter.memory.values()];
  const [nearest] = opponents.toSorted(
    (one, other) =>
      measureDistance(fighter.position, one.position) -
      measureDistance(fighter.position, other.position),
  );
  if (nearest === undefined) return;
  const { x, y } = fighter.position;
  const heading = Math.atan2(y - nearest.position.y, x - nearest.position.x);
  fighter.activity.movement = {
    action: "back-away",
    pace: "slow",
    heading,
    opponentId: nearest.id,
  };
}
