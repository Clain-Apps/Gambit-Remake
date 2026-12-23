import type {
  FightRecording,
  RecordedFighter,
  RecordedMoment,
} from "@/shared-types/game/fight-recording";

// Looks up how a recorded fight stood at any time. Nothing is remembered between two looks, so
// joining late, pausing and jumping about all just work.

export type FighterAtTime = RecordedMoment & {
  fighter: RecordedFighter;
  x: number;
  y: number;
  previousPose: RecordedMoment["pose"];
  millisecondsInPose: number;
};

export function readFightersAt({ fighters }: FightRecording, milliseconds: number) {
  return fighters.map((fighter) => readFighterAt(fighter, milliseconds));
}

export function readFighterAt(fighter: RecordedFighter, milliseconds: number): FighterAtTime {
  const { moments } = fighter;
  const index = findLastIndexUpTo(moments, milliseconds, ({ at }) => at);
  const moment = moments[index];
  let poseStart = index;
  while (poseStart > 0 && moments[poseStart - 1].pose === moment.pose) poseStart -= 1;
  return {
    ...moment,
    ...readPositionAt(fighter, milliseconds),
    fighter,
    previousPose: moments[Math.max(0, poseStart - 1)].pose,
    millisecondsInPose: Math.max(0, milliseconds - moments[poseStart].at),
  };
}

export function readPositionAt(
  { path }: RecordedFighter,
  milliseconds: number,
): { x: number; y: number } {
  const index = findLastIndexUpTo(path, milliseconds, ([at]) => at);
  const [startsAt, x, y] = path[index];
  const next = path[index + 1];
  if (next === undefined || milliseconds <= startsAt) return { x, y };
  const [endsAt, nextX, nextY] = next;
  const share = (milliseconds - startsAt) / (endsAt - startsAt);
  return { x: x + (nextX - x) * share, y: y + (nextY - y) * share };
}

// The first entry when the time is before all of them.
export function findLastIndexUpTo<Entry>(
  entries: readonly Entry[],
  milliseconds: number,
  readTime: (entry: Entry) => number,
): number {
  let lowest = 0;
  let highest = entries.length - 1;
  while (lowest < highest) {
    const middle = Math.ceil((lowest + highest) / 2);
    if (readTime(entries[middle]) <= milliseconds) lowest = middle;
    else highest = middle - 1;
  }
  return lowest;
}
