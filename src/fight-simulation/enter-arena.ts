import { arenaCentre } from "./arena";
import { countNoTimeYet, type FightEntrant, type FightingFighter } from "./fight-state";
import {
  calculateMaximumStamina,
  chooseBuild,
  maximumEnergy,
  readFreshness,
  steadySpirit,
} from "./fighter-capabilities";
import { createIdleActivity } from "./perform-action";
import type { Chance } from "./seeded-chance";

// How everybody stands, and what shape they are in, when the fight starts.
const startingDistanceFromCentre = 150;

// Evenly round a circle, so nobody starts closer to trouble. Who starts where is left to chance.
export function placeFighters(entrants: FightEntrant[], chance: Chance): FightingFighter[] {
  const firstAngle = chance.pickNumber(0, Math.PI * 2);
  const places = entrants
    .map((_, index) => ({ index, order: chance.pickFraction() }))
    .toSorted((one, other) => one.order - other.order)
    .map(({ index }) => index);
  return entrants.map((entrant, index) => {
    const angle = firstAngle + (places[index] / entrants.length) * Math.PI * 2;
    return createFightingFighter(
      entrant,
      {
        x: arenaCentre.x + Math.cos(angle) * startingDistanceFromCentre,
        y: arenaCentre.y + Math.sin(angle) * startingDistanceFromCentre,
      },
      chance,
    );
  });
}

function createFightingFighter(
  entrant: FightEntrant,
  position: FightingFighter["position"],
  chance: Chance,
): FightingFighter {
  const { condition, stats } = entrant;
  const freshness = readFreshness(entrant.exhaustion);
  const longAgo = -10_000;
  return {
    ...entrant,
    build: chooseBuild(stats),
    position,
    // Everybody starts with their eyes on the middle, so nobody has to look for an opponent.
    facing: position.x > arenaCentre.x ? "left" : "right",
    stamina:
      calculateMaximumStamina(entrant) * (condition.isInjured ? 0.65 : 1) * freshness.stamina,
    energy: (condition.isSick ? 5 : maximumEnergy) * freshness.energy,
    spirit: condition.isSick ? 2 : steadySpirit,
    isKnockedOut: false,
    activity: createIdleActivity(),
    plan: { intention: "observe", opponentId: null, startedAt: -1, reconsiderAt: 0 },
    memory: new Map(),
    rampageEndsAt: longAgo,
    hallucinationEndsAt: longAgo,
    lastBeingSickAt: longAgo,
    lastCombatAt: longAgo,
    lastTookHitAt: longAgo,
    lastLandedAttackAt: longAgo,
    lastAvoidedAttackAt: longAgo,
    lastAvoidedAttackBy: null,
    lastLookedBehindAt: longAgo,
    tally: {
      punchesThrown: 0,
      kicksThrown: 0,
      attacksLanded: 0,
      attacksAvoided: 0,
      counterattacks: 0,
      attacksFromBehind: 0,
      hitsFromBehind: 0,
      hitsWhileResting: 0,
      millisecondsFlanked: 0,
      damageDealt: 0,
      looksBehind: 0,
      rampages: 0,
      knockouts: 0,
      millisecondsByIntention: countNoTimeYet(),
    },
  };
}
