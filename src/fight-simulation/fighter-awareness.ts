import {
  calculateMaximumStamina,
  bodyWidths,
  readCapabilities,
  readStaminaShare,
} from "./fighter-capabilities";
import { isFacing } from "./fighter-reach";
import {
  listStandingFighters,
  type ActivityName,
  type FightingFighter,
  type FightState,
  type RememberedOpponent,
} from "./fight-state";

// What each fighter knows. Decisions only ever use this memory, never the true state of the fight,
// so a fighter can be wrong about what is behind them.

// Fighters see everybody on the side they face, and remember where they last saw everybody else.
export function lookAround(state: FightState): void {
  const standingFighters = listStandingFighters(state);
  const sights = standingFighters.map((fighter) => describeSight(fighter, state.now));
  for (const fighter of standingFighters) {
    for (const sight of sights) {
      if (sight.id === fighter.id) continue;
      if (isFacing(fighter.position, fighter.facing, sight.position)) {
        fighter.memory.set(sight.id, sight);
      } else {
        rememberUnseenOpponent(fighter, sight.id, state.now);
      }
    }
  }
}

// Being hit from behind tells a fighter who is there, as looking would.
export function noticeOpponent(
  fighter: FightingFighter,
  opponent: FightingFighter,
  now: number,
): void {
  fighter.memory.set(opponent.id, describeSight(opponent, now));
}

function describeSight(fighter: FightingFighter, now: number): RememberedOpponent {
  const { activity, plan, build } = fighter;
  const [stage] = activity.stages;
  const { strength, fitness, speed, isRampaging } = readCapabilities(fighter, now);
  const staminaShare = readStaminaShare(fighter);
  return {
    id: fighter.id,
    seenAt: now,
    isInSight: true,
    position: fighter.position,
    facing: fighter.facing,
    bodyWidth: bodyWidths[build],
    activity: activity.name,
    isExposed: stage?.isExposed === true,
    isWindingUp: activity.name === "attack" && stage?.isExposed !== true,
    isStunned: stage?.pose === "stunned",
    targetId: activity.targetId ?? plan.opponentId,
    strength,
    fitness,
    stamina: staminaShare * calculateMaximumStamina(fighter),
    staminaShare,
    energy: fighter.energy,
    spirit: fighter.spirit,
    speed,
    busyUntil: readBusyUntil(fighter),
    isRampaging,
  };
}

const activitiesToRecoverFrom: ActivityName[] = ["take-hit", "recover", "be-sick", "flinch"];

function readBusyUntil({ activity }: FightingFighter): number {
  const isRecovering =
    activity.stages[0]?.isExposed === true || activitiesToRecoverFrom.includes(activity.name);
  if (!isRecovering) return 0;
  return activity.stages
    .slice(1)
    .reduce((endsAt, { milliseconds }) => endsAt + milliseconds, activity.stageEndsAt);
}

// Everybody hears a knockout.
export function forgetOpponent(state: FightState, opponentId: string): void {
  for (const { memory } of state.fighters) memory.delete(opponentId);
}

function rememberUnseenOpponent(fighter: FightingFighter, opponentId: string, now: number): void {
  const remembered = fighter.memory.get(opponentId);
  if (remembered === undefined) return;
  if (remembered.isInSight) fighter.memory.set(opponentId, { ...remembered, isInSight: false });
  const isProvedWrong = isFacing(fighter.position, fighter.facing, remembered.position);
  if (isProvedWrong || now - remembered.seenAt > readMemoryLength(fighter, now)) {
    fighter.memory.delete(opponentId);
  }
}

// Clever fighters keep track of the ones they cannot see for much longer.
function readMemoryLength(fighter: FightingFighter, now: number): number {
  return 1500 + 900 * readCapabilities(fighter, now).intelligence;
}

export function listRememberedOpponents({ memory }: FightingFighter): RememberedOpponent[] {
  return [...memory.values()];
}
