import type { FighterBuild } from "@/shared-types/game/fight-recording";
import type { AttackKind, FightEntrant, FighterStats, FightingFighter, Pace } from "./fight-state";
import { blend, limitToShare, limit } from "./number-ranges";
import type { Chance } from "./seeded-chance";

// The one place that turns stats and conditions into what a fighter can do. Nothing is rounded, so
// every point of a stat makes a difference.

export const maximumEnergy = 10;
export const maximumSpirit = 5;
// How much of their stamina an injured fighter can have.
const injuredStaminaShare = 0.7;
// Below this share of their stamina anybody is hurt, and moves slower.
const hurtStaminaShare = 0.4;
const hurtSpeedShare = 0.9;
export const steadySpirit = 3;

const lowEnergy = 2.5;

export const bodyWidths: Record<FighterBuild, number> = { ordinary: 41, fast: 48, muscular: 57 };

export const averageAggression = 3;

export type Capabilities = FighterStats & {
  speed: number;
  // How much aggression pushes them to attack rather than do something else. It is never less than
  // ordinary, so that a passive fighter does not guard, look around or retreat any more than others.
  eagerness: number;
  // How often they do nothing when it is time to attack, from 0 to 1. Only for low aggression.
  passiveness: number;
  // How well the fighter reads a situation, from 0 to 1.
  judgement: number;
  isRampaging: boolean;
  isHallucinating: boolean;
};

export function readCapabilities(fighter: FightingFighter, now: number): Capabilities {
  const { stats, condition } = fighter;
  const isRampaging = now < fighter.rampageEndsAt;
  const isHallucinating = now < fighter.hallucinationEndsAt;

  let { strength, fitness, intelligence, aggression } = stats;
  if (condition.isSick) {
    strength *= 0.9;
    fitness *= 0.9;
  }
  const { power } = readFreshness(fighter.exhaustion);
  strength *= power;
  fitness *= power;
  if (condition.isDoped) {
    strength = strength * 1.3 + 1;
    fitness = fitness * 1.2 + 0.8;
    aggression += 2;
  }
  if (isHallucinating && !isRampaging) aggression *= 0.5;
  if (isRampaging) aggression *= 1.6;
  if (condition.isSick) aggression *= 0.7;
  if (isHallucinating) intelligence *= 0.4;

  let speed = Math.max(1, 3.3 + aggression * 0.25 - strength * 0.2 + fitness * 0.35);
  if (!isRampaging) {
    speed *= blend(0.5, 1, limitToShare(fighter.energy / lowEnergy));
  }

  return {
    strength,
    fitness,
    intelligence,
    aggression,
    speed,
    eagerness: Math.max(averageAggression, aggression),
    passiveness: isRampaging ? 0 : limitToShare(1 - aggression / averageAggression),
    judgement: 0.05 + 0.95 * (1 - Math.exp(-((intelligence / 8) ** 1.3))),
    isRampaging,
    isHallucinating,
  };
}

// What an exhausted fighter still has, as a share of the usual.
export function readFreshness(exhaustion: number): {
  power: number;
  stamina: number;
  energy: number;
  energyRegained: number;
} {
  const share = limitToShare(exhaustion / 100);
  return {
    // Of their strength and fitness.
    power: blend(1, 0.65, share),
    stamina: blend(1, 0.5, share),
    energy: blend(1, 0.1, share),
    energyRegained: blend(1, 0.5, share),
  };
}

export function chooseBuild({ strength, fitness }: FighterStats): FighterBuild {
  if (strength > 5 && strength >= fitness) return "muscular";
  return fitness > 5 ? "fast" : "ordinary";
}

export function calculateMaximumStamina({ stats }: Pick<FightEntrant, "stats">): number {
  return 2.6 + stats.strength * 0.8 + stats.fitness * 0.5;
}

// The most stamina they can have tonight. An injury does not heal between exchanges.
export function calculateStaminaCeiling(
  fighter: Pick<FightingFighter, "stats" | "condition">,
): number {
  return calculateMaximumStamina(fighter) * (fighter.condition.isInjured ? injuredStaminaShare : 1);
}

// An injured fighter is hurt from the first bell, whatever stamina they have.
export function isHurt(fighter: FightingFighter): boolean {
  return fighter.condition.isInjured || readStaminaShare(fighter) < hurtStaminaShare;
}

// Hallucinating and provoked: faster still, and they do not tire.
export function isInHallucinatingRampage(
  fighter: Pick<FightingFighter, "rampageEndsAt" | "hallucinationEndsAt">,
  now: number,
): boolean {
  return now < fighter.rampageEndsAt && now < fighter.hallucinationEndsAt;
}

export function readStaminaShare(fighter: FightingFighter): number {
  return limitToShare(fighter.stamina / calculateMaximumStamina(fighter));
}

export function readMaximumSpirit({ condition }: FightingFighter): number {
  return condition.isSick ? 4 : maximumSpirit;
}

const attackCosts: Record<AttackKind, number> = { punch: 3, kick: 4 };

export function readAttackCost(kind: AttackKind): number {
  return attackCosts[kind];
}

// A fighter without the energy for an attack can still throw it, but with much less behind it.
export function calculateDamage(
  attacker: FightingFighter,
  target: FightingFighter,
  kind: AttackKind,
  now: number,
): number {
  const { strength, aggression } = readCapabilities(attacker, now);
  // Aggression puts more behind an attack, though a quarter of what strength does.
  const force = strength + (aggression - averageAggression) / 4;
  let damage = kind === "punch" ? 0.5 + force * 0.3 : 1 + force * 0.6;
  damage *= blend(0.5, 1, limitToShare(attacker.energy / attackCosts[kind]));
  if (attacker.condition.isSick) damage *= 0.9;
  // Pulled punches and kicks, from somebody who is paid to lose.
  if (attacker.condition.isTakingADive) damage *= 0.3;
  return damage;
}

// Nobody moves in exactly the same time twice. Without this, whoever is a hair faster would land
// first in every exchange of blows, and one point of speed would decide the fight.
export function varyTiming(chance: Chance): number {
  return blend(0.9, 1.1, chance.pickFraction());
}

// Aggressive fighters throw attacks faster, and are ready for the next one sooner.
export function readAttackHaste(fighter: FightingFighter, now: number): number {
  const { aggression } = readCapabilities(fighter, now);
  return limit(1 - (aggression - averageAggression) * 0.02, 0.75, 1.1);
}

// Speeds up or slows down the stages of an attack, and the time it takes to answer one.
export function scaleActionTime(
  fighter: FightingFighter,
  milliseconds: number,
  now: number,
): number {
  const { speed, isRampaging } = readCapabilities(fighter, now);
  const scaled = milliseconds * 1.5 * Math.max(0.4, 1 - speed * 0.014);
  if (isInHallucinatingRampage(fighter, now)) return scaled * 0.55;
  if (isRampaging) return scaled * 0.8;
  return scaled * blend(1.3, 1, limitToShare(fighter.energy / lowEnergy));
}

const paces: Record<Pace, { speedFactor: number; energyPerSecond: number }> = {
  // Stepping in behind a punch or a kick.
  swinging: { speedFactor: 0.2, energyPerSecond: 0 },
  slow: { speedFactor: 0.5, energyPerSecond: 0 },
  normal: { speedFactor: 0.6, energyPerSecond: 0 },
  fast: { speedFactor: 0.8, energyPerSecond: 1.5 },
  "very-fast": { speedFactor: 1.3, energyPerSecond: 4 },
};

const unitsPerSecondPerSpeed = 25;

// How far a fighter gets in one second, and what it costs. Somebody with no energy left keeps
// going, only slower. A rampage costs nothing.
export function readPace(
  fighter: FightingFighter,
  pace: Pace,
  now: number,
): { unitsPerSecond: number; energyPerSecond: number } {
  const { speed, isRampaging } = readCapabilities(fighter, now);
  const isExhausted = !isRampaging && fighter.energy <= 0.1 && paces[pace].energyPerSecond > 0;
  const { speedFactor, energyPerSecond } = paces[isExhausted ? "normal" : pace];
  return {
    unitsPerSecond:
      speed * speedFactor * unitsPerSecondPerSpeed * (isHurt(fighter) ? hurtSpeedShare : 1),
    energyPerSecond: isRampaging ? 0 : energyPerSecond,
  };
}

export function calculateEnergyRegainedPerSecond(fighter: FightingFighter, now: number): number {
  const { fitness, isRampaging } = readCapabilities(fighter, now);
  const regained = (0.85 + fitness * 0.05 + (isRampaging ? 0.5 : 0)) / 2;
  const rested = regained * readFreshness(fighter.exhaustion).energyRegained;
  return fighter.condition.isSick ? rested * 0.85 : rested;
}

export type Recovery = { milliseconds: number; stamina: number; energy: number; spirit: number };

export function calculateRecovery(fighter: FightingFighter, now: number): Recovery {
  const { fitness } = readCapabilities(fighter, now);
  return {
    milliseconds: Math.max(800, 2300 - fitness * 80),
    stamina: 0.5 + fitness / 15,
    energy: 3,
    spirit: fighter.spirit < steadySpirit ? 1 : 0,
  };
}
