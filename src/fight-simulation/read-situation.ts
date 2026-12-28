import { measureDistance, measureRoomToEdge } from "./arena";
import {
  chooseRetreatDirection,
  measureStandingBetween,
  type RetreatDirection,
} from "./choose-direction";
import {
  maximumEnergy,
  readAttackHaste,
  readCapabilities,
  readPace,
  readStaminaShare,
  scaleActionTime,
  steadySpirit,
  type Capabilities,
} from "./fighter-capabilities";
import { listRememberedOpponents } from "./fighter-awareness";
import {
  isFacing,
  isTooClose,
  isWithinReach,
  measureGap,
  readBody,
  readSideOf,
} from "./fighter-reach";
import type { AttackKind, FightingFighter, RememberedOpponent } from "./fight-state";
import { blend, limitToShare } from "./number-ranges";
import { attackTimes } from "./perform-action";

// What a fighter makes of their position. It is worked out once per decision, from memory alone, and
// every decision uses the same reading. Shares run from 0 to 1. Poor judgement does not add random
// mistakes: it makes dangers and chances look smaller than they are.

const threatRange = 240;
const lookBehindFadeMilliseconds = 2500;
const engagedGap = 60;

export type OpponentReading = RememberedOpponent & {
  gap: number;
  isInReach: boolean;
  // Too close to swing at.
  isCrowding: boolean;
  isBehind: boolean;
  isTargetingMe: boolean;
  isBackTurned: boolean;
  // An easy target: looks the other way, with somebody else on their mind.
  isUnaware: boolean;
  // Trading blows with somebody else.
  isOccupied: boolean;
  // Strength, fitness and stamina together, whatever shape they are in otherwise.
  power: number;
  // How dangerous they are where they stand.
  threat: number;
  // How likely they are to interrupt a rest. Somebody who is after another fighter hardly matters,
  // unless they are close enough to change their mind.
  threatToRest: number;
  // How open they are to an attack right now.
  opening: number;
  // How ready they are to answer one. This is what a counterattack waits out.
  readiness: number;
  // How much fight they have in them: energy, spirit and stamina.
  vigour: number;
  // The chance of beating them in an even exchange, as the fighter judges it.
  odds: number;
  // How close they are to having to get away and rest, from 0 to 1.
  weariness: number;
};

export type Situation = {
  capabilities: Capabilities;
  opponents: OpponentReading[];
  // Including any the fighter has lost track of.
  opponentsLeft: number;
  // The opponent on the fighter's mind.
  opponent: OpponentReading | null;
  // Somebody far too strong to face alone, while there are others who could help to bring them down.
  mainThreat: OpponentReading | null;
  danger: number;
  dangerToRest: number;
  // Nobody they know of is after them.
  isLeftAlone: boolean;
  // Threatened from both sides at once.
  surrounded: number;
  // Has somebody on both sides, however far away. Worse the nearer they are.
  standingBetween: number;
  // Would rest with their back to the opponent most likely to come for them.
  isBackToDanger: boolean;
  // Nobody close by could punish a turned back.
  isSafeToTurn: boolean;
  // Somebody else is about to keep this fighter's opponent busy.
  canLeaveThemToIt: boolean;
  // The opponent will not have recovered before a kick arrives.
  hasTimeToKick: boolean;
  isTrapped: boolean;
  retreatDirection: RetreatDirection;
  crowdedByEdge: number;
  // How likely it is that somebody unnoticed is coming up behind.
  riskFromBehind: number;
  incomingAttack: boolean;
  // How the fighter stopped an attack a moment ago, while the attacker is still open.
  justStoppedAttackBy: "block" | "dodge" | null;
  // How much worse off they are than the opponent, in stats and in shape, from 0 to 1.
  outmatched: number;
  // How much more energy they have than the opponent, from -1 to 1. It decides who wins a chase.
  energyLead: number;
  // Whether they could get away, from -1, sure to be run down, to 1, easily. Poor judgement gives it
  // no thought.
  escapeLead: number;
  // The opponent is after them and close enough to stay on them.
  isEngaged: boolean;
  othersAreFighting: boolean;
  tiredness: number;
  hurt: number;
  discouraged: number;
  recoveryNeed: number;
  recoverySafety: number;
  secondsSinceCombat: number;
  secondsSinceStart: number;
};

export function readSituation(
  fighter: FightingFighter,
  opponentsLeft: number,
  now: number,
): Situation {
  const capabilities = readCapabilities(fighter, now);
  const { judgement } = capabilities;
  const rememberedOpponents = listRememberedOpponents(fighter);
  const opponents = rememberedOpponents
    .map((opponent) => readOpponent(fighter, opponent, rememberedOpponents, capabilities, now))
    .toSorted((one, other) => one.gap - other.gap);
  const mainThreat = findMainThreat(calculatePower(fighter.stamina, capabilities), opponents);
  const opponent = chooseOpponent(fighter, opponents, mainThreat, judgement);

  const danger = combineThreats(opponents.map(({ threat }) => threat));
  const dangerToRest = combineThreats(opponents.map(({ threatToRest }) => threatToRest));
  const isLeftAlone = !opponents.some(({ isTargetingMe }) => isTargetingMe);
  const riskFromBehind = readRiskFromBehind(fighter, opponents, opponentsLeft, now);
  const retreatDirection = chooseRetreatDirection(
    fighter,
    opponents.map(({ position, threat, id }) => ({
      position,
      threat,
      isOnMind: id === opponent?.id,
    })),
    judgement,
  );
  const hurt = 1 - readStaminaShare(fighter);
  const tiredness = 1 - limitToShare(fighter.energy / 6);
  const safety = (1 - dangerToRest) ** 2 * (1 - riskFromBehind * 0.5);
  const discouraged = limitToShare((steadySpirit - fighter.spirit) / steadySpirit);

  return {
    capabilities,
    opponents,
    opponentsLeft,
    opponent,
    mainThreat,
    danger,
    dangerToRest,
    isLeftAlone,
    surrounded: readSurrounded(fighter, opponents) * blend(0.15, 1, judgement),
    standingBetween: measureStandingBetween(
      fighter.position,
      opponents.map(({ position }) => position),
    ),
    isBackToDanger: !isLeftAlone && isMostDangerousBehind(opponents),
    isSafeToTurn: !opponents.some((other) => couldPunishTurnedBack(other, now)),
    canLeaveThemToIt: opponents.some(
      (other) =>
        opponent !== null &&
        other.id !== opponent.id &&
        other.targetId === opponent.id &&
        measureDistance(other.position, opponent.position) < 150,
    ),
    hasTimeToKick:
      opponent !== null &&
      (opponent.isBackTurned ||
        opponent.busyUntil - now >= readAttackMilliseconds(fighter, "kick", now)),
    isTrapped: danger > 0.6 && retreatDirection.gain < 0.12,
    retreatDirection,
    crowdedByEdge: 1 - limitToShare(measureRoomToEdge(fighter.position) / 60),
    riskFromBehind,
    incomingAttack: opponents.some(
      ({ isWindingUp, isTargetingMe, isInReach, isInSight }) =>
        isWindingUp && isTargetingMe && isInReach && isInSight,
    ),
    justStoppedAttackBy:
      now - fighter.lastAvoidedAttackAt < 1300 ? fighter.lastAvoidedAttackBy : null,
    outmatched: opponent === null ? 0 : limitToShare((0.5 - opponent.odds) * 3),
    energyLead: opponent === null ? 0 : (fighter.energy - opponent.energy) / maximumEnergy,
    escapeLead: opponent === null ? 0 : readEscapeLead(fighter, opponent, capabilities),
    isEngaged: opponent !== null && opponent.isTargetingMe && opponent.gap < engagedGap,
    othersAreFighting: opponents.some(({ id, targetId, isTargetingMe }) => {
      const target = opponents.find((other) => other.id === targetId);
      return !isTargetingMe && target?.targetId === id;
    }),
    tiredness,
    hurt,
    discouraged,
    recoveryNeed: 1 - (1 - tiredness * 0.9) * (1 - hurt * 0.8) * (1 - discouraged * 0.4),
    // Poor judgement takes for granted that there is time to rest.
    recoverySafety: blend(0.42, safety, limitToShare(judgement * 1.6)),
    secondsSinceStart: now / 1000,
    // Until their first exchange, a fighter is as impatient as if they had waited for ever.
    secondsSinceCombat: fighter.lastCombatAt < 0 ? Infinity : (now - fighter.lastCombatAt) / 1000,
  };
}

function readOpponent(
  fighter: FightingFighter,
  opponent: RememberedOpponent,
  everybody: RememberedOpponent[],
  capabilities: Capabilities,
  now: number,
): OpponentReading {
  const { judgement } = capabilities;
  const body = readBody(fighter);
  const gap = measureGap(body, opponent);
  const isTargetingMe = opponent.targetId === fighter.id;

  const vigour = readVigour(opponent, opponent.staminaShare);
  const myVigour = readVigour(fighter, readStaminaShare(fighter));
  const myPower = calculatePower(fighter.stamina, capabilities) * blend(0.5, 1, myVigour);
  const power = calculatePower(opponent.stamina, opponent);
  const theirPower = power * (opponent.isRampaging ? 1.4 : blend(0.5, 1, vigour));
  const trueOdds = myPower / Math.max(0.01, myPower + theirPower);

  const closeness = 1 - limitToShare(gap / threatRange) ** (isTargetingMe ? 1.6 : 1.3);
  // Somebody busy with another fighter is less of a worry.
  const attention = isTargetingMe ? 1 : 0.55;
  const isBackTurned = !isFacing(opponent.position, opponent.facing, fighter.position);
  const trueOpening = readTrueOpening(
    fighter,
    { ...opponent, isTargetingMe, isBackTurned, gap },
    now,
  );
  const isOccupied = !isTargetingMe && isTradingBlows(opponent, everybody);
  const threat = limitToShare(closeness * attention * blend(1.15, 0.7, trueOdds));
  return {
    ...opponent,
    isBackTurned,
    isUnaware: isBackTurned && !isTargetingMe && now - opponent.seenAt < 500,
    isOccupied,
    power,
    vigour,
    weariness: limitToShare((0.6 - vigour) / 0.4),
    gap,
    isInReach: isWithinReach(body, opponent),
    isCrowding: isTooClose(body, opponent),
    isBehind: !isFacing(fighter.position, fighter.facing, opponent.position),
    isTargetingMe,
    threat,
    threatToRest: isTargetingMe ? threat : (1 - limitToShare(gap / 120)) * (isOccupied ? 0.1 : 0.2),
    opening: trueOpening * blend(0.05, 1, judgement),
    readiness: 1 - trueOpening,
    odds: blend(0.5, trueOdds, judgement),
  };
}

// Quicker feet and more breath than whoever is after them.
function readEscapeLead(
  { energy }: FightingFighter,
  opponent: RememberedOpponent,
  { speed, judgement }: Capabilities,
): number {
  const quicker = (speed - opponent.speed) / Math.max(1, opponent.speed);
  const fresher = (energy - opponent.energy) / maximumEnergy;
  return Math.max(-1, Math.min(1, quicker * 2 + fresher)) * judgement;
}

function combineThreats(threats: number[]): number {
  return 1 - threats.reduce((safety, threat) => safety * (1 - threat), 1);
}

function calculatePower(
  stamina: number,
  { strength, fitness }: { strength: number; fitness: number },
): number {
  return (0.5 + strength * 0.3 + fitness * 0.2) * stamina;
}

function isTradingBlows(opponent: RememberedOpponent, everybody: RememberedOpponent[]): boolean {
  return everybody.some(
    (other) =>
      other.id !== opponent.id &&
      (other.id === opponent.targetId || other.targetId === opponent.id) &&
      measureDistance(other.position, opponent.position) < 130,
  );
}

function findMainThreat(myPower: number, opponents: OpponentReading[]): OpponentReading | null {
  if (opponents.length < 2) return null;
  const [strongest, second] = opponents.toSorted((one, other) => other.power - one.power);
  const standsOut = strongest.power > myPower * 1.4 && strongest.power > second.power * 1.2;
  return standsOut ? strongest : null;
}

function readVigour({ energy, spirit }: { energy: number; spirit: number }, staminaShare: number) {
  return (limitToShare(energy / 6) + limitToShare(spirit / 4) + staminaShare) / 3;
}

// Attacks take longer to recover from than blocks and dodges, so stopping one leaves the attacker
// open for a moment. An opening only counts if there is time to use it.
function readTrueOpening(
  fighter: FightingFighter,
  opponent: Pick<
    OpponentReading,
    "seenAt" | "isBackTurned" | "isTargetingMe" | "gap" | "busyUntil" | "activity"
  >,
  now: number,
): number {
  if (now - opponent.seenAt > 500) return 0;
  if (opponent.busyUntil > now) {
    const { unitsPerSecond } = readPace(fighter, "fast", now);
    const millisecondsToGetThere = (opponent.gap / unitsPerSecond) * 1000;
    const strikesAt = now + millisecondsToGetThere + readAttackMilliseconds(fighter, "punch", now);
    if (strikesAt <= opponent.busyUntil) return 1;
    // A rest is often followed by another.
    if (opponent.activity === "recover") return 0.6;
  }
  // Somebody far away may well have turned round by the time an attack gets there.
  if (opponent.isBackTurned) {
    return blend(1, 0.2, limitToShare(opponent.gap / 250));
  }
  if (opponent.activity === "defend") return 0;
  return opponent.isTargetingMe ? 0.1 : 0.35;
}

function readAttackMilliseconds(fighter: FightingFighter, kind: AttackKind, now: number): number {
  const { windUp, strike } = attackTimes[kind];
  return scaleActionTime(fighter, windUp + strike, now) * readAttackHaste(fighter, now);
}

function isMostDangerousBehind(opponents: OpponentReading[]): boolean {
  let mostDangerous: OpponentReading | null = null;
  for (const opponent of opponents) {
    if (mostDangerous === null || opponent.threatToRest > mostDangerous.threatToRest)
      mostDangerous = opponent;
  }
  return mostDangerous?.isBehind ?? false;
}

function couldPunishTurnedBack(opponent: OpponentReading, now: number): boolean {
  const { gap, isTargetingMe, isBackTurned, busyUntil, activity } = opponent;
  if (gap > 90 || !isTargetingMe || isBackTurned) return false;
  // Two or three steps are enough of a head start.
  return busyUntil - now < 250 && activity !== "look-behind";
}

// Clever fighters pick the opponent worth attacking, or worth worrying about. The rest take whoever
// is nearest, and stay fixed on them.
function chooseOpponent(
  fighter: FightingFighter,
  opponents: OpponentReading[],
  mainThreat: OpponentReading | null,
  judgement: number,
): OpponentReading | null {
  let chosen: OpponentReading | null = null;
  let bestScore = -Infinity;
  for (const opponent of opponents) {
    const isAlreadyOnMind = opponent.id === fighter.plan.opponentId;
    const score =
      -opponent.gap / 100 +
      (isAlreadyOnMind ? blend(1, 0.3, judgement) : 0) +
      judgement * (opponent.opening * 1.2 + (opponent.odds - 0.5) * 4) -
      (opponent.isRampaging && !opponent.isTargetingMe && !isEasyTarget(opponent) ? judgement : 0) +
      (isEasyTarget(opponent) ? judgement * 0.8 : 0) +
      judgement * readUseAgainstMainThreat(opponent, mainThreat) +
      (opponent.gap < 60 && opponent.isTargetingMe ? 1 : 0);
    if (score <= bestScore) continue;
    bestScore = score;
    chosen = opponent;
  }
  return chosen;
}

// Likely to be reached before they turn round. Somebody trading blows has no time to look.
export function isEasyTarget({ isUnaware, isOccupied, gap }: OpponentReading): boolean {
  return isUnaware && gap < (isOccupied ? 280 : 130);
}

// While somebody keeps the main threat busy, that is the time to help bring them down, and not to
// attack the helper.
function readUseAgainstMainThreat(
  opponent: OpponentReading,
  mainThreat: OpponentReading | null,
): number {
  if (mainThreat === null || !mainThreat.isOccupied) return 0;
  if (opponent.id === mainThreat.id) return 2.5;
  return opponent.isTargetingMe ? 0 : -1.5;
}

function readSurrounded({ position }: FightingFighter, opponents: OpponentReading[]): number {
  const threats = { left: 0, right: 0 };
  for (const opponent of opponents) {
    const side = readSideOf(position, opponent.position);
    // Only somebody nearby can close a trap.
    if (opponent.gap < 150) threats[side] = Math.max(threats[side], opponent.threat);
  }
  return Math.min(threats.left, threats.right);
}

function readRiskFromBehind(
  fighter: FightingFighter,
  opponents: OpponentReading[],
  opponentsLeft: number,
  now: number,
): number {
  const lookedAgo = now - Math.max(fighter.lastLookedBehindAt, -lookBehindFadeMilliseconds);
  const isAnybodyUnaccountedFor = opponents.length < opponentsLeft;
  let risk = isAnybodyUnaccountedFor ? 1 - Math.exp(-lookedAgo / lookBehindFadeMilliseconds) : 0;
  for (const { isBehind, isInSight, seenAt, gap } of opponents) {
    if (!isBehind || isInSight) continue;
    const doubt = 1 - Math.exp(-(now - seenAt) / lookBehindFadeMilliseconds);
    risk = Math.max(risk, doubt * (1 - 0.5 * limitToShare(gap / 400)));
  }
  return risk;
}
