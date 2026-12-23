import { measureRoomToEdge } from "./arena";
import { chooseRetreatDirection, type RetreatDirection } from "./choose-direction";
import {
  calculateMaximumStamina,
  readCapabilities,
  readStaminaShare,
  steadySpirit,
  type Capabilities,
} from "./fighter-capabilities";
import { listRememberedOpponents } from "./fighter-awareness";
import { isFacing, isWithinReach, measureGap, readBody, readSideOf } from "./fighter-reach";
import type { FightingFighter, RememberedOpponent } from "./fight-state";
import { blend, limitToShare } from "./number-ranges";

// What a fighter makes of their position. It is worked out once per decision, from memory alone, and
// every decision uses the same reading. Shares run from 0 to 1. Poor judgement does not add random
// mistakes: it makes dangers and chances look smaller than they are.

const threatRange = 240;
const lookBehindFadeMilliseconds = 2500;

export type OpponentReading = RememberedOpponent & {
  gap: number;
  isInReach: boolean;
  isBehind: boolean;
  isTargetingMe: boolean;
  // How dangerous they are where they stand.
  threat: number;
  // How open they are to an attack right now.
  opening: number;
  // The chance of beating them in an even exchange, as the fighter judges it.
  odds: number;
};

export type Situation = {
  capabilities: Capabilities;
  opponents: OpponentReading[];
  // Including any the fighter has lost track of.
  opponentsLeft: number;
  // The opponent on the fighter's mind.
  opponent: OpponentReading | null;
  danger: number;
  // Threatened from both sides at once.
  surrounded: number;
  isTrapped: boolean;
  retreatDirection: RetreatDirection;
  crowdedByEdge: number;
  // How likely it is that somebody unnoticed is coming up behind.
  riskFromBehind: number;
  incomingAttack: boolean;
  othersAreFighting: boolean;
  tiredness: number;
  hurt: number;
  recoveryNeed: number;
  recoverySafety: number;
  secondsSinceCombat: number;
};

export function readSituation(
  fighter: FightingFighter,
  opponentsLeft: number,
  now: number,
): Situation {
  const capabilities = readCapabilities(fighter, now);
  const { judgement } = capabilities;
  const opponents = listRememberedOpponents(fighter)
    .map((opponent) => readOpponent(fighter, opponent, capabilities, now))
    .toSorted((one, other) => one.gap - other.gap);
  const opponent = chooseOpponent(fighter, opponents, judgement);

  const danger = 1 - opponents.reduce((safety, { threat }) => safety * (1 - threat), 1);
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
  const discouraged = limitToShare((steadySpirit - fighter.spirit) / steadySpirit);

  return {
    capabilities,
    opponents,
    opponentsLeft,
    opponent,
    danger,
    surrounded: readSurrounded(fighter, opponents) * blend(0.15, 1, judgement),
    isTrapped: danger > 0.6 && retreatDirection.gain < 0.12,
    retreatDirection,
    crowdedByEdge: 1 - limitToShare(measureRoomToEdge(fighter.position) / 60),
    riskFromBehind,
    incomingAttack: opponents.some(
      ({ isWindingUp, isTargetingMe, isInReach, isInSight }) =>
        isWindingUp && isTargetingMe && isInReach && isInSight,
    ),
    othersAreFighting: opponents.some(({ id, targetId, isTargetingMe }) => {
      const target = opponents.find((other) => other.id === targetId);
      return !isTargetingMe && target?.targetId === id;
    }),
    tiredness,
    hurt,
    recoveryNeed: 1 - (1 - tiredness * 0.9) * (1 - hurt * 0.6) * (1 - discouraged * 0.3),
    // Poor judgement takes for granted that there is time to rest.
    recoverySafety: blend(0.7, (1 - danger) * (1 - riskFromBehind * 0.5), judgement),
    secondsSinceCombat: (now - Math.max(0, fighter.lastCombatAt)) / 1000,
  };
}

function readOpponent(
  fighter: FightingFighter,
  opponent: RememberedOpponent,
  { judgement, strength }: Capabilities,
  now: number,
): OpponentReading {
  const body = readBody(fighter);
  const gap = measureGap(body, opponent);
  const isTargetingMe = opponent.targetId === fighter.id;

  const myPower = (0.5 + strength * 0.3) * fighter.stamina;
  const theirPower = (0.5 + opponent.strength * 0.3) * opponent.stamina;
  const trueOdds = myPower / Math.max(0.01, myPower + theirPower);

  const closeness = 1 - limitToShare(gap / threatRange) ** (isTargetingMe ? 1.6 : 1.3);
  // Somebody busy with another fighter is less of a worry.
  const attention = isTargetingMe ? 1 : 0.55;
  return {
    ...opponent,
    gap,
    isInReach: isWithinReach(body, opponent),
    isBehind: !isFacing(fighter.position, fighter.facing, opponent.position),
    isTargetingMe,
    threat: limitToShare(closeness * attention * blend(1.15, 0.7, trueOdds)),
    opening: readTrueOpening(fighter, opponent, isTargetingMe, now) * blend(0.1, 1, judgement),
    odds: blend(0.5, trueOdds, judgement),
  };
}

function readTrueOpening(
  fighter: FightingFighter,
  opponent: RememberedOpponent,
  isTargetingMe: boolean,
  now: number,
): number {
  if (now - opponent.seenAt > 500) return 0;
  const isBackTurned = !isFacing(opponent.position, opponent.facing, fighter.position);
  if (isBackTurned || opponent.isExposed) return 1;
  switch (opponent.activity) {
    case "take-hit":
    case "recover":
    case "be-sick":
    case "flinch":
      return 0.9;
    case "defend":
      return 0;
    default:
      return isTargetingMe ? 0.1 : 0.45;
  }
}

// Clever fighters pick the opponent worth attacking, or worth worrying about. The rest take whoever
// is nearest, and stay fixed on them.
function chooseOpponent(
  fighter: FightingFighter,
  opponents: OpponentReading[],
  judgement: number,
): OpponentReading | null {
  let chosen: OpponentReading | null = null;
  let bestScore = -Infinity;
  for (const opponent of opponents) {
    const isAlreadyOnMind = opponent.id === fighter.plan.opponentId;
    const score =
      -opponent.gap / 100 +
      (isAlreadyOnMind ? blend(1, 0.3, judgement) : 0) +
      judgement * (opponent.opening * 0.8 + (opponent.odds - 0.5) * 1.5) +
      (opponent.isInReach && opponent.isTargetingMe ? 0.8 : 0);
    if (score <= bestScore) continue;
    bestScore = score;
    chosen = opponent;
  }
  return chosen;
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

export function readMissingStamina(fighter: FightingFighter): number {
  return calculateMaximumStamina(fighter) - fighter.stamina;
}
