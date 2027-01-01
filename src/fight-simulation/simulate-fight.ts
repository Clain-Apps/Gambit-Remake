import type { FightRecording } from "@/shared-types/game/fight-recording";
import { flinchIfInjured, sufferAfflictions } from "./afflictions";
import { measureDistance } from "./arena";
import { decideWhatToDo } from "./decide-what-to-do";
import type { LoggedDecision } from "./decision-log";
import { placeFighters } from "./enter-arena";
import {
  listStandingFighters,
  type FighterTally,
  type FightingFighter,
  type FightSetup,
  type FightState,
} from "./fight-state";
import { forgetOpponent, lookAround } from "./fighter-awareness";
import { closeRangeDistance } from "./fighter-reach";
import {
  calculateEnergyCeiling,
  calculateEnergyRegainedPerSecond,
  steadySpirit,
} from "./fighter-capabilities";
import { landStrikes, type Strike } from "./land-strikes";
import { moveFighters } from "./move-fighters";
import { changeSpirit, finishStage, startStages } from "./perform-action";
import { roarIfRampaging } from "./rampage";
import { createFightRecorder } from "./record-fight";
import { createSeededChance } from "./seeded-chance";

// Movement happens this often. Attacks and decisions happen at their own exact times in between.
const stepMilliseconds = 20;
const celebrationMilliseconds = 2500;
const secondsUntilNervesSettle = 5;

export type FightResult = {
  recording: FightRecording;
  // Null when the fight was a draw.
  winnerId: string | null;
  // When it was decided, which is before the recording ends.
  decidedAt: number;
  isOutOfTime: boolean;
  tallies: { fighterId: string; tally: FighterTally }[];
  decisions: LoggedDecision[];
};

// Runs a whole fight at once, without waiting for anything. It ends when one fighter or nobody is
// left standing, or when time runs out, which is a draw. Nothing outside the set-up affects it.
export function simulateFight(
  { seed, entrants, maximumSeconds }: FightSetup,
  { keepsDecisions = false }: { keepsDecisions?: boolean } = {},
): FightResult {
  const chance = createSeededChance(seed);
  const state: FightState = {
    now: 0,
    chance,
    events: [],
    fighters: placeFighters(entrants, chance),
  };
  const recorder = createFightRecorder(state.fighters);
  const decisions: LoggedDecision[] = [];
  const endsAt = maximumSeconds * 1000;
  let nextStepAt = 0;

  while (state.now < endsAt && listStandingFighters(state).length > 1) {
    const isMovementStep = state.now >= nextStepAt;
    if (isMovementStep) {
      nextStepAt += stepMilliseconds;
      moveFighters(state, stepMilliseconds);
      for (const fighter of listStandingFighters(state)) passTime(fighter, state);
      countTimeFlanked(state);
      recorder.recordPositions(state);
    }
    finishStages(state);
    lookAround(state);
    decisions.push(...decideWhatToDo(state, keepsDecisions));
    recorder.recordMoments(state);
    state.now = Math.min(endsAt, findNextMoment(state, nextStepAt));
  }

  const standingFighters = listStandingFighters(state);
  const winner = standingFighters.length === 1 ? standingFighters[0] : null;
  const decidedAt = state.now;
  if (winner !== null) {
    startStages(winner, "celebrate", state.now, [{ pose: "victorious", milliseconds: Infinity }]);
  }
  recorder.recordMoments(state);
  state.now += celebrationMilliseconds;

  const winnerId = winner?.id ?? null;
  return {
    recording: recorder.finish(state, winnerId),
    winnerId,
    decidedAt,
    isOutOfTime: standingFighters.length > 1,
    tallies: state.fighters.map(({ id, tally }) => ({ fighterId: id, tally })),
    decisions,
  };
}

function passTime(fighter: FightingFighter, state: FightState): void {
  const { now } = state;
  const seconds = stepMilliseconds / 1000;
  fighter.energy = Math.min(
    calculateEnergyCeiling(fighter),
    fighter.energy + calculateEnergyRegainedPerSecond(fighter, now) * seconds,
  );
  // Away from the fighting, spirit slowly settles, up or down.
  const isOutOfCombat = now - Math.max(0, fighter.lastCombatAt) > secondsUntilNervesSettle * 1000;
  if (isOutOfCombat && fighter.spirit !== steadySpirit) {
    const change = Math.min(seconds * 0.5, Math.abs(steadySpirit - fighter.spirit));
    changeSpirit(fighter, Math.sign(steadySpirit - fighter.spirit) * change, now);
  }
  sufferAfflictions(fighter, state, stepMilliseconds);
  fighter.tally.millisecondsByIntention[fighter.plan.intention] += stepMilliseconds;
}

function countTimeFlanked(state: FightState): void {
  const standingFighters = listStandingFighters(state);
  for (const fighter of standingFighters) {
    const { position, tally } = fighter;
    const closeOpponents = standingFighters.filter(
      (other) =>
        other !== fighter && measureDistance(position, other.position) < closeRangeDistance,
    );
    const isFlanked =
      closeOpponents.some((other) => other.position.x < position.x) &&
      closeOpponents.some((other) => other.position.x > position.x);
    if (isFlanked) tally.millisecondsFlanked += stepMilliseconds;
  }
}

function finishStages(state: FightState): void {
  const { now, chance } = state;
  const strikes: Strike[] = [];
  const finishingFighters = listStandingFighters(state).filter(
    ({ activity }) => activity.stages.length > 0 && activity.stageEndsAt <= now,
  );
  for (const fighter of finishingFighters) {
    const { strike, isSkillful } = fighter.activity.stages[0];
    if (strike === undefined) {
      const finishedActivity = finishStage(fighter, now);
      if (finishedActivity !== null) flinchIfInjured(fighter, finishedActivity, now, chance);
      roarIfRampaging(fighter, now);
    } else {
      strikes.push({
        attacker: fighter,
        kind: strike,
        targetId: fighter.activity.targetId,
        isSkillful,
      });
    }
  }
  landStrikes(state, strikes);
  for (const { id, isKnockedOut } of state.fighters) {
    if (isKnockedOut) forgetOpponent(state, id);
  }
}

function findNextMoment(state: FightState, nextStepAt: number): number {
  return listStandingFighters(state).reduce(
    (earliest, { activity }) => Math.min(earliest, Math.max(activity.stageEndsAt, state.now)),
    nextStepAt,
  );
}
