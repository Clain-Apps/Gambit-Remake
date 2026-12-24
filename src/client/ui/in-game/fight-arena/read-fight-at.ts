import type {
  FightEvent,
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
  // From the start of the pose to the next one. Infinite for the last pose of the fight.
  poseMilliseconds: number;
  // How far they have come since the pose started.
  distanceInPose: number;
  millisecondsInMood: number;
  // Since their latest attack arrived, and since they were last hit. Infinite before the first time.
  millisecondsSinceAttack: number;
  millisecondsSinceHit: number;
  // Whose body or guard that attack met. Null when it met nobody.
  struckId: string | null;
};

const landedKinds: FightEvent["kind"][] = ["punch-landed", "kick-landed"];
const contactKinds: FightEvent["kind"][] = [...landedKinds, "attack-blocked"];
const attackKinds: FightEvent["kind"][] = [...contactKinds, "attack-dodged", "attack-missed"];

export function readFightersAt({ fighters, events }: FightRecording, milliseconds: number) {
  return fighters.map((fighter) => readFighterAt(fighter, milliseconds, events));
}

export function readFighterAt(
  fighter: RecordedFighter,
  milliseconds: number,
  events: FightEvent[] = [],
): FighterAtTime {
  const { moments } = fighter;
  const index = findLastIndexUpTo(moments, milliseconds, ({ at }) => at);
  const moment = moments[index];
  let poseStart = index;
  while (poseStart > 0 && moments[poseStart - 1].pose === moment.pose) poseStart -= 1;
  let moodStart = index;
  while (moodStart > 0 && moments[moodStart - 1].mood === moment.mood) moodStart -= 1;
  let nextPose = index + 1;
  while (nextPose < moments.length && moments[nextPose].pose === moment.pose) nextPose += 1;
  const poseStartsAt = moments[poseStart].at;
  const latestAttack = events.findLast(
    ({ at, kind, fighterId }) =>
      at <= milliseconds && fighterId === fighter.id && attackKinds.includes(kind),
  );
  const latestHit = events.findLast(
    ({ at, kind, otherFighterId }) =>
      at <= milliseconds && otherFighterId === fighter.id && landedKinds.includes(kind),
  );
  return {
    ...moment,
    ...readPositionAt(fighter, milliseconds),
    fighter,
    previousPose: moments[Math.max(0, poseStart - 1)].pose,
    millisecondsInPose: Math.max(0, milliseconds - poseStartsAt),
    poseMilliseconds: (moments[nextPose]?.at ?? Infinity) - poseStartsAt,
    distanceInPose: measureDistanceWalked(fighter, poseStartsAt, milliseconds),
    millisecondsInMood: Math.max(0, milliseconds - moments[moodStart].at),
    millisecondsSinceAttack: milliseconds - (latestAttack?.at ?? -Infinity),
    millisecondsSinceHit: milliseconds - (latestHit?.at ?? -Infinity),
    struckId:
      latestAttack && contactKinds.includes(latestAttack.kind) ? latestAttack.otherFighterId : null,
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

function measureDistanceWalked(fighter: RecordedFighter, from: number, to: number): number {
  let distance = 0;
  let previous = readPositionAt(fighter, from);
  function walkTo(next: { x: number; y: number }): void {
    distance += Math.hypot(next.x - previous.x, next.y - previous.y);
    previous = next;
  }

  const { path } = fighter;
  for (let index = findLastIndexUpTo(path, from, ([at]) => at); index < path.length; index += 1) {
    const [at, x, y] = path[index];
    if (at >= to) break;
    if (at > from) walkTo({ x, y });
  }
  if (to > from) walkTo(readPositionAt(fighter, to));
  return distance;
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
