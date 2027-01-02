import { noticeOpponent } from "./fighter-awareness";
import {
  calculateDamage,
  calculateMaximumStamina,
  calculateStaminaCeiling,
  happensSkillfully,
  readCapabilities,
  readStaminaShare,
  readAttackHaste,
  scaleActionTime,
  isDiving,
  skillfulMoves,
  varyTiming,
} from "./fighter-capabilities";
import { isFacing, isWithinReach } from "./fighter-reach";
import { findFighter, type AttackKind, type FightingFighter, type FightState } from "./fight-state";
import { attackTimes, changeSpirit, payForAttack, startStages } from "./perform-action";
import { startRampageIfProvoked } from "./rampage";

// What happens when attacks arrive. Every attack that arrives at the same instant is judged by how
// things stood just before it, and only then do they all take effect. So two fighters can hit each
// other at once, a fighter's last punch still counts as they are knocked out, and the order fighters
// are listed in never matters. The last two standing can knock each other out, which is a draw.

export type Strike = {
  attacker: FightingFighter;
  kind: AttackKind;
  targetId: string | null;
  isSkillful?: boolean;
};

type Outcome = "hit" | "blocked" | "dodged" | "missed";

type JudgedStrike = Strike & {
  target: FightingFighter | undefined;
  outcome: Outcome;
  damage: number;
  // The target blocked or dodged it so well that the attacker is thrown off balance.
  isStoppedSkillfully: boolean;
};

// The chance of an attack getting past somebody who is ready for it.
const weightOfTakingTheHit = 4;

// Any punch can leave its target dazed, a little more often when they are nearly beaten.
export const stunRules = {
  chance: 0.04,
  extraChanceWhenWornDown: 0.03,
  wornDownStaminaShare: 0.35,
  milliseconds: 500,
};

// Of an injury from one kick that lands, to whoever it lands on.
export const kickInjuryRules = {
  chance: 0.06,
  chanceWhenInjured: 0.3,
};

export function landStrikes(state: FightState, strikes: Strike[]): void {
  const judgedStrikes = strikes.map((strike) => judgeStrike(state, strike));
  for (const strike of judgedStrikes) followThrough(state, strike);
  for (const target of new Set(judgedStrikes.map((strike) => strike.target))) {
    if (target === undefined) continue;
    answerStrikes(
      state,
      target,
      judgedStrikes.filter((strike) => strike.target === target && strike.outcome !== "missed"),
    );
  }
  for (const { attacker, kind, target, outcome } of judgedStrikes) {
    if (target === undefined || outcome !== "hit") continue;
    const isSeeingThings = state.now < attacker.hallucinationEndsAt;
    if (kind === "kick" || target.isKnockedOut || isSeeingThings) {
      startRampageIfProvoked(state, attacker, target.isKnockedOut);
    }
  }
}

function judgeStrike(state: FightState, strike: Strike): JudgedStrike {
  const { attacker, kind } = strike;
  const target = findFighter(state, strike.targetId);
  if (target === undefined || target.isKnockedOut || !isWithinReach(attacker, target)) {
    return { ...strike, target, outcome: "missed", damage: 0, isStoppedSkillfully: false };
  }
  const outcome = chooseAnswer(state, attacker, target, kind);
  if (outcome !== "hit") {
    const isStoppedSkillfully = happensSkillfully(target, state.now, state.chance);
    return { ...strike, target, outcome, damage: 0, isStoppedSkillfully };
  }
  const damage =
    calculateDamage(attacker, target, kind, state.now) *
    (strike.isSkillful ? skillfulMoves.damageFactor : 1);
  return { ...strike, target, outcome, damage, isStoppedSkillfully: false };
}

function chooseAnswer(
  { now, chance }: FightState,
  attacker: FightingFighter,
  target: FightingFighter,
  kind: AttackKind,
): Outcome {
  const { dodge, block, hit } = weighAnswers(attacker, target, kind, now);
  const pick = chance.pickFraction() * (dodge + block + hit);
  if (pick < dodge) return "dodged";
  return pick < dodge + block ? "blocked" : "hit";
}

// Being fitter than the attacker is what makes a dodge likely, and being stronger what makes a block
// likely. Intelligence is about choosing to guard at the right time, so it only helps a little here.
export function weighAnswers(
  attacker: FightingFighter,
  target: FightingFighter,
  kind: AttackKind,
  now: number,
): { dodge: number; block: number; hit: number } {
  const mine = readCapabilities(target, now);
  const theirs = readCapabilities(attacker, now);
  const { activity, energy, spirit } = target;
  const isGuarding = activity.name === "defend";

  const either = 6 + mine.intelligence * 0.3 + (spirit - attacker.spirit) + (energy <= 2 ? -3 : 0);
  // A kick's bonus is bigger than the one for guarding, so that even a guard dodges more kicks than it
  // blocks.
  const dodging = either + 2 * (mine.fitness - theirs.fitness) + (kind === "kick" ? 6 : 0);
  const blocking =
    either +
    2 * (mine.strength - theirs.strength) +
    (kind === "punch" ? 4 : 0) +
    (isGuarding ? 4 : 0);

  const willingness = isDiving(target, now) ? 0.4 : 1;
  const ability = readReadiness(attacker, target, mine.intelligence) * willingness;
  return {
    dodge: Math.max(1, dodging) * ability,
    block: Math.max(1, blocking) * ability,
    hit: weightOfTakingTheHit,
  };
}

// How able the target is to answer, from 0 to 1. Guarding is what makes the difference. Nobody can
// answer an attack from behind, or while they are throwing one themselves.
function readReadiness(
  attacker: FightingFighter,
  target: FightingFighter,
  intelligence: number,
): number {
  if (!isFacing(target.position, target.facing, attacker.position)) return 0;
  const { name, movement, stages } = target.activity;
  switch (name) {
    case "defend":
    case "block":
    case "dodge":
      return 1;
    case "deciding":
    case "watch":
    // Fury does not stop them answering as usual, which cuts the roar short.
    case "roar":
    case "daze":
      return 0.18;
    case "move":
      return movement?.action === "back-away" ? 0.45 : 0.1;
    case "recover":
      // About half as able as somebody standing there, and a clever one keeps an eye out.
      return 0.07 + 0.005 * intelligence;
    case "take-hit":
      // Finding their feet again, though not at first, and never while stunned.
      return stages.length <= 1 ? 0.07 : 0;
    default:
      return 0;
  }
}

function followThrough(state: FightState, strike: JudgedStrike): void {
  const { attacker, kind, target, outcome, isStoppedSkillfully } = strike;
  const { now } = state;
  const hasLanded = outcome === "hit";
  const { afterHit, afterMiss } = attackTimes[kind];
  payForAttack(attacker, kind, now);
  const haste = readAttackHaste(attacker, now);
  function varyAttackTime(milliseconds: number): number {
    return takeTime(state, attacker, milliseconds) * haste;
  }
  // Every exchange changes the picture, so nobody attacks again out of habit.
  attacker.plan.reconsiderAt = now;
  startStages(attacker, "attack", now, [
    ...(isStoppedSkillfully
      ? [
          {
            pose: "stunned" as const,
            milliseconds: skillfulMoves.staggerMilliseconds * varyTiming(state.chance),
            isExposed: true,
          },
        ]
      : []),
    {
      pose: "standing",
      milliseconds: varyAttackTime((hasLanded ? afterHit : afterMiss) * 0.4),
      isExposed: true,
    },
    {
      pose: "standing",
      milliseconds: varyAttackTime((hasLanded ? afterHit : afterMiss) * 0.6),
      isExposed: true,
    },
  ]);
  attacker.activity.targetId = target?.id ?? null;
  if (target === undefined) return;

  const eventKinds = {
    hit: kind === "punch" ? "punch-landed" : "kick-landed",
    blocked: "attack-blocked",
    dodged: "attack-dodged",
    missed: "attack-missed",
  } as const;
  state.events.push({
    at: now,
    kind: eventKinds[outcome],
    fighterId: attacker.id,
    otherFighterId: target.id,
    isFromBehind: hasLanded && !isFacing(target.position, target.facing, attacker.position),
  });
  if (outcome === "missed") return;
  attacker.lastCombatAt = now;
  changeSpirit(attacker, hasLanded ? 1 : -1, now);
  if (hasLanded) {
    attacker.lastLandedAttackAt = now;
    attacker.tally.attacksLanded += 1;
    if (isCounterattack(attacker, now)) attacker.tally.counterattacks += 1;
  }
}

// Whether they stopped an attack only a moment ago.
function isCounterattack({ lastAvoidedAttackAt }: FightingFighter, now: number): boolean {
  return now - lastAvoidedAttackAt < 2000;
}

// One answer for the body, however many attacks arrive: being hit outweighs a block or a dodge.
function answerStrikes(state: FightState, target: FightingFighter, strikes: JudgedStrike[]): void {
  if (strikes.length === 0) return;
  const { now } = state;
  target.lastCombatAt = now;
  target.plan.reconsiderAt = now;
  for (const { attacker } of strikes) noticeOpponent(target, attacker, now);

  const hits = strikes.filter(({ outcome }) => outcome === "hit");
  if (hits.length === 0) {
    const [{ outcome }] = strikes;
    const isDodge = outcome === "dodged";
    const pose = isDodge ? "dodging" : "blocking";
    const isSkillful = strikes.some(({ isStoppedSkillfully }) => isStoppedSkillfully);
    startStages(target, isDodge ? "dodge" : "block", now, [
      { pose, milliseconds: takeTime(state, target, 500), isSkillful },
      { pose, milliseconds: takeTime(state, target, 200), isSkillful },
    ]);
    changeSpirit(target, 1, now);
    target.lastAvoidedAttackAt = now;
    target.lastAvoidedAttackBy = isDodge ? "dodge" : "block";
    target.tally.attacksAvoided += strikes.length;
    return;
  }

  if (target.activity.name === "recover") target.tally.hitsWhileResting += 1;
  for (const { attacker, damage } of hits) {
    const isFromBehind = !isFacing(target.position, target.facing, attacker.position);
    if (isFromBehind) {
      target.tally.hitsFromBehind += 1;
      attacker.tally.attacksFromBehind += 1;
    }
    attacker.tally.damageDealt += Math.min(damage, Math.max(0, target.stamina));
    target.stamina -= damage;
  }
  for (const { attacker, kind } of hits) {
    if (kind === "kick") riskKickInjury(state, target, attacker);
  }
  changeSpirit(target, -hits.length, now);
  target.lastTookHitAt = now;

  // Somebody taking a dive stays down as soon as it looks believable.
  const isDivingNow = isDiving(target, now) && readStaminaShare(target) < 0.2;
  if (target.stamina <= calculateMaximumStamina(target) * 0.001 || isDivingNow) {
    knockOut(state, target, hits[0].attacker);
    return;
  }
  const isStunned = hits.some(({ kind }) => kind === "punch") && isStunnedByPunch(state, target);
  startStages(target, "take-hit", now, [
    { pose: "taking-hit", milliseconds: takeTime(state, target, 500) },
    ...(isStunned
      ? [
          {
            pose: "stunned" as const,
            milliseconds: stunRules.milliseconds * varyTiming(state.chance),
          },
        ]
      : []),
    { pose: "taking-hit", milliseconds: takeTime(state, target, 450) },
  ]);
  startRampageIfProvoked(state, target, false);
}

// It takes hold at once. One injury a fight is enough, as a second would change nothing.
function riskKickInjury(
  state: FightState,
  target: FightingFighter,
  attacker: FightingFighter,
): void {
  const isAlreadyHurtTonight = state.events.some(
    ({ kind, fighterId }) => kind === "injured" && fighterId === target.id,
  );
  if (isAlreadyHurtTonight) return;
  const { chance: usual, chanceWhenInjured } = kickInjuryRules;
  if (!state.chance.happens(target.condition.isInjured ? chanceWhenInjured : usual)) return;
  // A new object, because the set-up of the fight shares the old one.
  target.condition = { ...target.condition, isInjured: true };
  target.stamina = Math.min(target.stamina, calculateStaminaCeiling(target));
  state.events.push({
    at: state.now,
    kind: "injured",
    fighterId: target.id,
    otherFighterId: attacker.id,
  });
}

function isStunnedByPunch({ chance }: FightState, target: FightingFighter): boolean {
  const { chance: usual, extraChanceWhenWornDown, wornDownStaminaShare } = stunRules;
  const isWornDown = readStaminaShare(target) < wornDownStaminaShare;
  return chance.happens(usual + (isWornDown ? extraChanceWhenWornDown : 0));
}

function takeTime(
  { chance, now }: FightState,
  fighter: FightingFighter,
  milliseconds: number,
): number {
  return scaleActionTime(fighter, milliseconds, now) * varyTiming(chance);
}

function knockOut(state: FightState, target: FightingFighter, attacker: FightingFighter): void {
  target.isKnockedOut = true;
  target.stamina = 0;
  startStages(target, "knocked-out", state.now, [
    { pose: "knocked-out", milliseconds: Number.POSITIVE_INFINITY },
  ]);
  attacker.tally.knockouts += 1;
  state.events.push({
    at: state.now,
    kind: "knocked-out",
    fighterId: target.id,
    otherFighterId: attacker.id,
  });
}
