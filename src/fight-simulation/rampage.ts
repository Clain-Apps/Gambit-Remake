import type { FightingFighter, FightState } from "./fight-state";
import { calculateMaximumStamina, readCapabilities } from "./fighter-capabilities";

// A rampage: some seconds of fury with no guard, no retreat, and no thought for energy.
const rampageMilliseconds = 5000;

// Somebody seeing things who gets into a real exchange may lose themselves in it.
const hallucinatingRampageChance = 0.25;

// Checked after a fighter takes a hit or lands a kick, and for somebody seeing things, a punch.
export function startRampageIfProvoked(
  { now, chance, events }: FightState,
  fighter: FightingFighter,
  hasKnockedSomebodyOut: boolean,
): void {
  const { aggression, isRampaging, isHallucinating } = readCapabilities(fighter, now);
  // Somebody taking a dive does not forget that they are.
  if (isRampaging || fighter.isKnockedOut || fighter.condition.isTakingADive) return;
  const missingStamina = calculateMaximumStamina(fighter) - fighter.stamina;
  let percentage = aggression * fighter.spirit * 1.5 - missingStamina;
  if (now - fighter.lastLandedAttackAt < 1000) percentage += 10;
  if (hasKnockedSomebodyOut) percentage += 15;
  if (fighter.energy <= 2) percentage -= 5;
  if (!chance.happens(isHallucinating ? hallucinatingRampageChance : percentage / 100)) return;

  fighter.rampageEndsAt = now + rampageMilliseconds;
  // What they see stays with them for as long as the fury does.
  if (isHallucinating) fighter.hallucinationEndsAt = fighter.rampageEndsAt;
  fighter.plan.reconsiderAt = now;
  fighter.tally.rampages += 1;
  events.push({ at: now, kind: "rampage-started", fighterId: fighter.id, otherFighterId: null });
}
