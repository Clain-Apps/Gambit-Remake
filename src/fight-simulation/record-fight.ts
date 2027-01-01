import { overtrainedExhaustion } from "./fighter-capabilities";
import type {
  FighterMood,
  FighterStatus,
  FightRecording,
  RecordedFighter,
  RecordedMoment,
} from "@/shared-types/game/fight-recording";
import { maximumEnergy, readStaminaShare } from "./fighter-capabilities";
import type { FightingFighter, FightState } from "./fight-state";

// Turns the fight into what a spectator sees. Only changes are kept, and a walk is a point every
// so often, so that a whole fight stays small enough to send to a phone.
const millisecondsBetweenPoints = 240;

// One training session is enough to come in dripping. What is left of it weeks later shows less.
const drippingExhaustion = 25;

type FighterTrack = {
  recorded: RecordedFighter;
  previousTime: number;
  previousPosition: { x: number; y: number };
  isMoving: boolean;
};

export type FightRecorder = {
  // Called whenever something may have changed.
  recordMoments(state: FightState): void;
  // Called after every step of movement.
  recordPositions(state: FightState): void;
  finish(state: FightState, winnerId: string | null): FightRecording;
};

export function createFightRecorder(fighters: FightingFighter[]): FightRecorder {
  const tracks: FighterTrack[] = fighters.map(
    ({ id, name, build, condition, exhaustion, position }) => ({
      recorded: {
        id,
        name,
        build,
        wasAssaulted: condition.wasAssaulted,
        wasHurtInTraining: condition.isInjured && !condition.wasAssaulted,
        statuses: listStatuses(condition),
        isOvertrained: exhaustion >= overtrainedExhaustion,
        sweatFromTraining: roundShare(Math.min(1, exhaustion / drippingExhaustion)),
        moments: [],
        path: [[0, round(position.x), round(position.y)]],
      },
      previousTime: 0,
      previousPosition: position,
      isMoving: false,
    }),
  );

  function recordMoments({ fighters, now }: FightState): void {
    fighters.forEach((fighter, index) => recordMoment(tracks[index], fighter, now));
  }

  function recordPositions({ fighters, now }: FightState): void {
    fighters.forEach((fighter, index) => recordPosition(tracks[index], fighter, now));
  }

  function finish(state: FightState, winnerId: string | null): FightRecording {
    return {
      durationMilliseconds: Math.round(state.now),
      fighters: tracks.map(({ recorded }) => recorded),
      events: state.events.map((event) => ({ ...event, at: Math.round(event.at) })),
      winnerId,
    };
  }

  return { recordMoments, recordPositions, finish };
}

function listStatuses({ isInjured, isSick, isHallucinating }: FightingFighter["condition"]) {
  const statuses: FighterStatus[] = [];
  if (isInjured) statuses.push("injured");
  if (isSick) statuses.push("poisoned");
  if (isHallucinating) statuses.push("hallucinating");
  return statuses;
}

function recordMoment({ recorded }: FighterTrack, fighter: FightingFighter, now: number): void {
  const previous = recorded.moments.at(-1);
  const moment: RecordedMoment = {
    at: Math.round(now),
    pose: fighter.activity.stages[0]?.pose ?? previous?.pose ?? "standing",
    facing: fighter.facing,
    mood: readMood(fighter, now),
    stamina: roundShare(readStaminaShare(fighter)),
    energy: roundShare(fighter.energy / maximumEnergy),
    spirit: Math.round(fighter.spirit),
    ...(fighter.activity.stages[0]?.isSkillful ? { isSkillful: true } : {}),
  };
  if (previous === undefined || isWorthKeeping(previous, moment)) recorded.moments.push(moment);
}

function isWorthKeeping(previous: RecordedMoment, moment: RecordedMoment): boolean {
  return (
    previous.pose !== moment.pose ||
    previous.isSkillful !== moment.isSkillful ||
    previous.facing !== moment.facing ||
    previous.mood !== moment.mood ||
    previous.stamina !== moment.stamina ||
    previous.spirit !== moment.spirit ||
    // Energy changes all the time, so only a visible difference counts.
    Math.abs(previous.energy - moment.energy) >= 0.1
  );
}

function readMood(fighter: FightingFighter, now: number): FighterMood {
  if (now < fighter.rampageEndsAt) return "rampaging";
  return now < fighter.hallucinationEndsAt ? "hallucinating" : "normal";
}

function recordPosition(track: FighterTrack, { position }: FightingFighter, now: number): void {
  const { previousPosition, previousTime, isMoving, recorded } = track;
  const hasMoved = position.x !== previousPosition.x || position.y !== previousPosition.y;
  const lastPointAt = recorded.path[recorded.path.length - 1][0];

  function addPoint(at: number, { x, y }: { x: number; y: number }): void {
    recorded.path.push([Math.round(at), round(x), round(y)]);
  }

  if (hasMoved && !isMoving) addPoint(previousTime, previousPosition);
  if (hasMoved && now - lastPointAt >= millisecondsBetweenPoints) addPoint(now, position);
  if (!hasMoved && isMoving) addPoint(previousTime, previousPosition);
  track.isMoving = hasMoved;
  track.previousTime = now;
  track.previousPosition = position;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function roundShare(value: number): number {
  return Math.round(value * 100) / 100;
}
