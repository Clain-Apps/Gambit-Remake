import type { FighterPose } from "@/shared-types/game/fight-recording";
import type { ActionName } from "./choose-action";
import {
  calculateRecovery,
  calculateEnergyCeiling,
  isDiving,
  maximumSpirit,
  steadySpirit,
  readAttackCost,
  readAttackHaste,
  readCapabilities,
  calculateStaminaCeiling,
  isInHallucinatingRampage,
  scaleActionTime,
} from "./fighter-capabilities";
import { isFacing, turnRound } from "./fighter-reach";
import type {
  Activity,
  ActivityName,
  ActivityStage,
  AttackKind,
  FightingFighter,
  MovementAction,
  Pace,
} from "./fight-state";
import { blend, limit } from "./number-ranges";

// Carrying out what was decided: how long each action takes, what it costs, and what it gives.

export const attackTimes: Record<
  AttackKind,
  {
    windUp: number;
    strike: number;
    afterHit: number;
    afterMiss: number;
  }
> = {
  // Milliseconds at a speed of zero, before scaling. They are the original game's.
  punch: { windUp: 100, strike: 100, afterHit: 770, afterMiss: 1070 },
  kick: { windUp: 200, strike: 240, afterHit: 970, afterMiss: 1270 },
};

const movements: Record<MovementAction, { pace: Pace; pose: FighterPose }> = {
  approach: { pace: "normal", pose: "walking" },
  charge: { pace: "fast", pose: "running" },
  "make-room": { pace: "normal", pose: "backing-away" },
  "back-away": { pace: "slow", pose: "backing-away" },
  "find-better-position": { pace: "fast", pose: "running" },
  flee: { pace: "very-fast", pose: "running" },
  wander: { pace: "normal", pose: "walking" },
};

const turningMilliseconds = 100;
const movementMilliseconds = 240;

export function startAction(
  fighter: FightingFighter,
  action: ActionName,
  heading: number,
  now: number,
  // How quick this attack is compared with the fighter's usual ones.
  timing = 1,
  isSkillful = false,
): void {
  switch (action) {
    case "punch":
    case "kick":
      startAttack(fighter, action, fighter.plan.opponentId, now, timing, isSkillful);
      return;
    case "swing-at-nothing":
      startAttack(fighter, "punch", null, now, timing);
      return;
    case "kick-at-nothing":
      startAttack(fighter, "kick", null, now, timing);
      return;
    case "guard-at-nothing":
      startStages(fighter, "defend", now, [{ pose: "defending", milliseconds: 700 }]);
      return;
    case "duck-at-nothing":
      startStages(fighter, "dodge", now, [{ pose: "dodging", milliseconds: 500 }]);
      return;
    case "guard":
      startStages(fighter, "defend", now, [{ pose: "defending", milliseconds: 700 }], true);
      return;
    case "watch": {
      // Somebody clever is quicker to see a chance come up.
      const milliseconds = blend(550, 150, readCapabilities(fighter, now).judgement);
      startStages(fighter, "watch", now, [{ pose: "standing", milliseconds }], true);
      return;
    }
    case "do-nothing":
      startStages(fighter, "watch", now, [{ pose: "standing", milliseconds: 800 }]);
      return;
    case "rest": {
      const { milliseconds } = calculateRecovery(fighter, now);
      startStages(fighter, "recover", now, [{ pose: "recovering", milliseconds }]);
      return;
    }
    case "turn-round":
      fighter.facing = turnRound(fighter.facing);
      startStages(fighter, "watch", now, [{ pose: "standing", milliseconds: turningMilliseconds }]);
      return;
    case "look-behind":
      fighter.tally.looksBehind += 1;
      fighter.facing = turnRound(fighter.facing);
      startStages(fighter, "look-behind", now, [{ pose: "standing", milliseconds: 260 }]);
      return;
    default:
      startMoving(fighter, action, heading, now);
  }
}

function startAttack(
  fighter: FightingFighter,
  kind: AttackKind,
  targetId: string | null,
  now: number,
  timing: number,
  isSkillful = false,
): void {
  const { windUp, strike } = attackTimes[kind];
  const haste = readAttackHaste(fighter, now) * timing;
  startStages(
    fighter,
    "attack",
    now,
    [
      {
        pose: `${kind}-wind-up`,
        milliseconds: scaleActionTime(fighter, windUp, now) * haste,
        isSkillful,
      },
      {
        pose: kind === "punch" ? "punching" : "kicking",
        milliseconds: scaleActionTime(fighter, strike, now) * haste,
        strike: kind,
        isSkillful,
      },
    ],
    true,
  );
  fighter.activity.targetId = targetId;
  if (kind === "punch") fighter.tally.punchesThrown += 1;
  else fighter.tally.kicksThrown += 1;
}

function startMoving(
  fighter: FightingFighter,
  action: MovementAction,
  heading: number,
  now: number,
): void {
  const { pace, pose } = movements[action];
  const { opponentId } = fighter.plan;
  startStages(fighter, "move", now, [{ pose, milliseconds: movementMilliseconds }]);
  fighter.activity.movement = { action, pace, heading, opponentId };
}

// Replaces whatever the fighter was doing. Turning to the opponent takes a moment first.
export function startStages(
  fighter: FightingFighter,
  name: ActivityName,
  now: number,
  stages: ActivityStage[],
  facesOpponent = false,
): void {
  const opponent = fighter.memory.get(fighter.plan.opponentId ?? "");
  const allStages = [...stages];
  if (
    facesOpponent &&
    opponent !== undefined &&
    !isFacing(fighter.position, fighter.facing, opponent.position)
  ) {
    fighter.facing = turnRound(fighter.facing);
    allStages.unshift({ pose: "standing", milliseconds: turningMilliseconds });
  }
  fighter.activity = {
    name,
    stages: allStages,
    stageEndsAt: now + allStages[0].milliseconds,
    targetId: null,
    movement: null,
  };
}

export function createIdleActivity(): Activity {
  return { name: "deciding", stages: [], stageEndsAt: 0, targetId: null, movement: null };
}

// Moves on to the next stage. After the last one, the fighter is free to decide again.
// Returns the activity that is now complete, if any.
export function finishStage(fighter: FightingFighter, now: number): ActivityName | null {
  const { activity } = fighter;
  activity.stages.shift();
  if (activity.stages.length > 0) {
    // Counted from the planned time, so that no time is lost between stages.
    activity.stageEndsAt += activity.stages[0].milliseconds;
    return null;
  }
  if (activity.name === "recover") finishRecovering(fighter, now);
  if (activity.name === "look-behind") {
    fighter.lastLookedBehindAt = now;
    if (remembersSomebodyBehind(fighter)) fighter.facing = turnRound(fighter.facing);
  }
  // The heading is kept for a moment, so that the next step can carry on the same way.
  fighter.activity = { ...createIdleActivity(), movement: activity.movement };
  return activity.name;
}

// After a look behind, there is only a reason to turn back if somebody was in front before.
function remembersSomebodyBehind({ memory, position, facing }: FightingFighter): boolean {
  return [...memory.values()].some((opponent) => !isFacing(position, facing, opponent.position));
}

function finishRecovering(fighter: FightingFighter, now: number): void {
  const { stamina, energy, spirit } = calculateRecovery(fighter, now);
  fighter.stamina = Math.min(calculateStaminaCeiling(fighter), fighter.stamina + stamina);
  fighter.energy = Math.min(calculateEnergyCeiling(fighter), fighter.energy + energy);
  changeSpirit(fighter, spirit, now);
}

export function payForAttack(fighter: FightingFighter, kind: AttackKind, now: number): void {
  if (isInHallucinatingRampage(fighter, now)) return;
  fighter.energy = Math.max(0, fighter.energy - readAttackCost(kind));
}

export function changeSpirit(fighter: FightingFighter, change: number, now: number): void {
  // Somebody taking a dive knows how this ends, so losing does not upset them.
  const lowest = isDiving(fighter, now) ? Math.min(steadySpirit, fighter.spirit) : 0;
  fighter.spirit = limit(fighter.spirit + change, lowest, maximumSpirit);
}
