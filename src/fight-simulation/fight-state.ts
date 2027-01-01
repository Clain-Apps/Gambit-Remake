import type {
  Facing,
  FightEvent,
  FighterBuild,
  FighterPose,
} from "@/shared-types/game/fight-recording";
import type { Point } from "./arena";
import type { Chance } from "./seeded-chance";

export type FighterStats = {
  strength: number;
  fitness: number;
  intelligence: number;
  aggression: number;
  skill: number;
};

// What managers did to a fighter before the fight.
export type FightCondition = {
  isInjured: boolean;
  // Only for show: it is the injury that slows them down.
  wasAssaulted: boolean;
  isDoped: boolean;
  isSick: boolean;
  isHallucinating: boolean;
  isTakingADive: boolean;
};

export type FightEntrant = {
  id: string;
  name: string;
  stats: FighterStats;
  // From 0 for rested to 100 for worn out before the first bell.
  exhaustion: number;
  condition: FightCondition;
};

// Everything that decides a fight. The same set-up always gives the same fight.
export type FightSetup = {
  seed: number;
  entrants: FightEntrant[];
  maximumSeconds: number;
};

export type AttackKind = "punch" | "kick";

// What a fighter is trying to achieve. It outlasts the single actions that serve it.
export type Intention = "engage" | "defend" | "observe" | "reposition" | "escape" | "recover";

export type Plan = {
  intention: Intention;
  // The opponent on the fighter's mind.
  opponentId: string | null;
  startedAt: number;
  // Until then the fighter sticks to the plan, unless something important happens.
  reconsiderAt: number;
};

export type Pace = "swinging" | "slow" | "normal" | "fast" | "very-fast";

export type MovementAction =
  "approach" | "charge" | "make-room" | "back-away" | "find-better-position" | "flee" | "wander";

export type Movement = {
  action: MovementAction;
  pace: Pace;
  // Radians, with 0 to the right and a quarter turn upwards. An approach or a charge steers itself.
  heading: number;
  opponentId: string | null;
};

export type ActivityName =
  | "deciding"
  | "attack"
  | "defend"
  | "move"
  | "recover"
  | "look-behind"
  | "watch"
  | "take-hit"
  | "block"
  | "dodge"
  | "feel-sick"
  | "be-sick"
  | "flinch"
  | "roar"
  | "daze"
  | "knocked-out"
  | "celebrate";

export type ActivityStage = {
  pose: FighterPose;
  milliseconds: number;
  // The attack lands, or misses, when this stage ends.
  strike?: AttackKind;
  // Not yet able to fight back after an attack or a hit.
  isExposed?: boolean;
  // Done better than usual, which shows. See skillfulMoves in fighter-capabilities.ts.
  isSkillful?: boolean;
};

// What a fighter's body is busy with, one stage after another.
export type Activity = {
  name: ActivityName;
  stages: ActivityStage[];
  stageEndsAt: number;
  targetId: string | null;
  movement: Movement | null;
};

// What a fighter last saw of an opponent. It may be out of date.
export type RememberedOpponent = {
  id: string;
  seenAt: number;
  isInSight: boolean;
  position: Point;
  facing: Facing;
  activity: ActivityName;
  isExposed: boolean;
  isWindingUp: boolean;
  isStunned: boolean;
  targetId: string | null;
  strength: number;
  fitness: number;
  stamina: number;
  staminaShare: number;
  energy: number;
  spirit: number;
  // How quick they are on their feet just now.
  speed: number;
  // When they will have recovered from an attack, a hit or a rest. In the past if they already have.
  busyUntil: number;
  isRampaging: boolean;
};

// Totals for judging the simulation. They never influence the fight.
export type FighterTally = {
  punchesThrown: number;
  kicksThrown: number;
  attacksLanded: number;
  attacksAvoided: number;
  // Attacks landed on somebody who was still recovering from one this fighter had just stopped.
  counterattacks: number;
  skillfulMoves: number;
  attacksFromBehind: number;
  hitsFromBehind: number;
  hitsWhileResting: number;
  // Time spent with somebody close on both sides.
  millisecondsFlanked: number;
  damageDealt: number;
  looksBehind: number;
  rampages: number;
  knockouts: number;
  millisecondsByIntention: Record<Intention, number>;
};

export function countNoTimeYet(): Record<Intention, number> {
  return { engage: 0, defend: 0, observe: 0, reposition: 0, escape: 0, recover: 0 };
}

export type FightingFighter = FightEntrant & {
  build: FighterBuild;
  position: Point;
  facing: Facing;
  stamina: number;
  energy: number;
  spirit: number;
  isKnockedOut: boolean;
  activity: Activity;
  plan: Plan;
  memory: Map<string, RememberedOpponent>;
  rampageEndsAt: number;
  // A rampage has started, and they roar as soon as they have finished what they are doing.
  isAboutToRoar: boolean;
  hallucinationEndsAt: number;
  lastBeingSickAt: number;
  // When they will throw up, once they have felt it coming.
  vomitsAt: number | null;
  // Whether they had the sense to get away first.
  isGettingClear: boolean;
  // Times are before the fight started when it has not happened yet.
  lastCombatAt: number;
  lastTookHitAt: number;
  lastLandedAttackAt: number;
  lastAvoidedAttackAt: number;
  lastAvoidedAttackBy: "block" | "dodge" | null;
  lastLookedBehindAt: number;
  tally: FighterTally;
};

export type FightState = {
  // Milliseconds since the fight started.
  now: number;
  fighters: FightingFighter[];
  chance: Chance;
  events: FightEvent[];
};

export function listStandingFighters({ fighters }: FightState): FightingFighter[] {
  return fighters.filter(({ isKnockedOut }) => !isKnockedOut);
}

export function findFighter(
  { fighters }: FightState,
  fighterId: string | null,
): FightingFighter | undefined {
  return fighters.find(({ id }) => id === fighterId);
}
