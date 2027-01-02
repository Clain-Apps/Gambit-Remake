import type {
  FightEvent,
  FighterStatus,
  FightRecording,
  RecordedFighter,
  RecordedMoment,
} from "@/shared-types/game/fight-recording";

// Looks up how a recorded fight stood at any time. Nothing is remembered between two looks, so
// joining late, pausing and jumping about all just work.

// A punch or a kick, from the moment the arm or leg goes out until it is back.
export type Strike = {
  kind: "punch" | "kick";
  startsAt: number;
  // Since it went out.
  milliseconds: number;
  arrivesAfter: number;
  lasts: number;
  isSkillful?: boolean;
};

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
  // Units of the arena in a second, right now.
  speed: number;
  // Away from where they are facing.
  isGoingBackwards: boolean;
  millisecondsInMood: number;
  strike: Strike | null;
  // For the rest of the fight, from the first time they were in real trouble.
  isBruised: boolean;
  // A kick has injured them at some point before now in this fight.
  isHurtInFight: boolean;
  // What they came in with, and an injury once they have picked one up.
  statuses: FighterStatus[];
  // Whom the strike they are showing met. Null when it met nobody's body or guard.
  contact: { at: number; struckId: string } | null;
  // The latest punch or kick to have landed on them. Null before the first.
  lastHit: { kind: Strike["kind"]; isFromBehind: boolean } | null;
};

// After it arrives, the arm or leg stays out for this many times as long as it took to get there. That
// is the first part of the time in which the fighter cannot do anything else yet.
const followThroughs = { punch: 3, kick: 1.6 };

const millisecondsAroundNow = 40;

// Below these shares a fighter is shown worn out or hurt.
export const lowEnergy = 0.3;
export const lowStamina = 0.4;
// How long somebody who is knocked out is still on their feet or knees.
export const millisecondsBeforeLying = 350;

const bruisingStamina = 0.25;

const contactKinds: FightEvent["kind"][] = ["punch-landed", "kick-landed", "attack-blocked"];

// How far out the arm or leg is, from 0 to 1. It shoots out, stays out for the whole blow, and comes
// back quickly at the end.
export function readReach({ milliseconds, arrivesAfter, lasts }: Strike): number {
  const goingOut = 1 - (1 - limitToShare(milliseconds / (arrivesAfter * 0.6))) ** 3;
  const comingBack = limitToShare((milliseconds - lasts * 0.82) / (lasts * 0.18));
  return goingOut * (1 - comingBack ** 2);
}

function limitToShare(value: number): number {
  return Math.min(1, Math.max(0, value));
}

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
  // Another blow while still reeling from the last one starts the pose again, so that it shows.
  const blowAt = isReeling(moment.pose)
    ? events.findLast(
        ({ at, kind, otherFighterId }) =>
          at > moments[poseStart].at &&
          at <= milliseconds &&
          otherFighterId === fighter.id &&
          (kind === "punch-landed" || kind === "kick-landed"),
      )?.at
    : undefined;
  const poseStartsAt = blowAt ?? moments[poseStart].at;
  const poseEndsAt = moments[nextPose]?.at ?? Infinity;
  const strike = findStrike(moments, poseStart, poseEndsAt, milliseconds);
  // An attack arrives at the moment its pose ends.
  const contact =
    strike &&
    events.find(
      ({ at, kind, fighterId }) =>
        at > strike.startsAt &&
        at <= strike.startsAt + strike.arrivesAfter &&
        fighterId === fighter.id &&
        contactKinds.includes(kind),
    );
  const isHurtInFight = events.some(
    ({ at, kind, fighterId }) =>
      kind === "injured" && fighterId === fighter.id && at <= milliseconds,
  );
  return {
    ...moment,
    isHurtInFight,
    statuses:
      isHurtInFight && !fighter.statuses.includes("injured")
        ? ["injured", ...fighter.statuses]
        : fighter.statuses,
    ...readPositionAt(fighter, milliseconds),
    fighter,
    previousPose:
      blowAt === undefined ? moments[Math.max(0, poseStart - 1)].pose : ("standing" as const),
    millisecondsInPose: Math.max(0, milliseconds - poseStartsAt),
    poseMilliseconds: poseEndsAt - poseStartsAt,
    distanceInPose: measureDistanceWalked(fighter, poseStartsAt, milliseconds),
    ...readMovement(fighter, moment, milliseconds),
    strike,
    isBruised: moments.slice(0, index + 1).some(({ stamina }) => stamina < bruisingStamina),
    millisecondsInMood: Math.max(0, milliseconds - moments[moodStart].at),
    contact: contact?.otherFighterId ? { at: contact.at, struckId: contact.otherFighterId } : null,
    lastHit: findLastHit(events, fighter.id, milliseconds),
  };
}

function isReeling(pose: RecordedMoment["pose"]): boolean {
  return pose === "taking-hit" || pose === "flinching";
}

function findLastHit(
  events: FightEvent[],
  fighterId: string,
  milliseconds: number,
): FighterAtTime["lastHit"] {
  const hit = events.findLast(
    ({ at, kind, otherFighterId }) =>
      at <= milliseconds &&
      otherFighterId === fighterId &&
      (kind === "punch-landed" || kind === "kick-landed"),
  );
  if (hit === undefined) return null;
  return {
    kind: hit.kind === "kick-landed" ? "kick" : "punch",
    isFromBehind: hit.isFromBehind ?? false,
  };
}

// The strike that is out at this moment, also while the fighter already counts as standing after it.
function findStrike(
  moments: RecordedMoment[],
  poseStart: number,
  poseEndsAt: number,
  milliseconds: number,
): Strike | null {
  const poseStartsAt = moments[poseStart].at;
  const kind = readStrikeKind(moments[poseStart]);
  if (kind !== null) {
    const arrivesAfter = poseEndsAt - poseStartsAt;
    return createStrike(kind, poseStartsAt, arrivesAfter, moments[poseStart]);
  }
  const kindBefore = poseStart === 0 ? null : readStrikeKind(moments[poseStart - 1]);
  if (kindBefore === null || moments[poseStart].pose !== "standing") return null;
  let strikeStart = poseStart - 1;
  while (strikeStart > 0 && moments[strikeStart - 1].pose === moments[strikeStart].pose) {
    strikeStart -= 1;
  }
  const { at } = moments[strikeStart];
  const strike = createStrike(kindBefore, at, poseStartsAt - at, moments[strikeStart]);
  return strike.milliseconds < strike.lasts ? strike : null;

  function createStrike(
    strikeKind: Strike["kind"],
    startsAt: number,
    arrivesAfter: number,
    { isSkillful }: RecordedMoment,
  ) {
    return {
      kind: strikeKind,
      startsAt,
      milliseconds: milliseconds - startsAt,
      arrivesAfter,
      lasts: arrivesAfter * (1 + followThroughs[strikeKind]),
      isSkillful,
    };
  }
}

function readStrikeKind({ pose }: RecordedMoment): Strike["kind"] | null {
  if (pose === "punching") return "punch";
  return pose === "kicking" ? "kick" : null;
}

function readMovement(
  fighter: RecordedFighter,
  { pose, facing }: RecordedMoment,
  milliseconds: number,
): Pick<FighterAtTime, "speed" | "isGoingBackwards"> {
  const before = readPositionAt(fighter, milliseconds - millisecondsAroundNow);
  const after = readPositionAt(fighter, milliseconds + millisecondsAroundNow);
  const across = after.x - before.x;
  const distance = Math.hypot(across, after.y - before.y);
  // Straight up or down the ring is neither, so then it is what they mean to do.
  const isAcross = Math.abs(across) > distance * 0.25;
  return {
    speed: (distance / (2 * millisecondsAroundNow)) * 1000,
    isGoingBackwards: isAcross ? across > 0 !== (facing === "right") : pose === "backing-away",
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
