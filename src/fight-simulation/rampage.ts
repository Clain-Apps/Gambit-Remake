import type { FightingFighter, FightState } from "./fight-state";
import { readCapabilities } from "./fighter-capabilities";
import { readMissingStamina } from "./read-situation";

// A rampage: some seconds of fury with no guard, no retreat, and no thought for energy.
const rampageMilliseconds = 5000;

// Checked after a fighter takes a hit or lands a kick.
export function startRampageIfProvoked(
  { now, chance, events }: FightState,
  fighter: FightingFighter,
  hasKnockedSomebodyOut: boolean,
): void {
  const { aggression, isRampaging, isHallucinating } = readCapabilities(fighter, now);
  if (isRampaging || fighter.isKnockedOut) return;
  let percentage = aggression * fighter.spirit * 1.5 - readMissingStamina(fighter);
  if (now - fighter.lastLandedAttackAt < 1000) percentage += 10;
  if (isHallucinating) percentage += 10;
  if (hasKnockedSomebodyOut) percentage += 15;
  if (fighter.energy <= 2) percentage -= 5;
  if (fighter.condition.isInjured) percentage *= 1.2;
  if (!chance.happens(percentage / 100)) return;

  fighter.rampageEndsAt = now + rampageMilliseconds;
  fighter.plan.reconsiderAt = now;
  fighter.tally.rampages += 1;
  events.push({ at: now, kind: "rampage-started", fighterId: fighter.id, otherFighterId: null });
}
