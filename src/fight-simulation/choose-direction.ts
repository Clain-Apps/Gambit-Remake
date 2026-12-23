import {
  arenaCentre,
  keepInsideArena,
  measureDistance,
  measureRoomToEdge,
  type Point,
} from "./arena";
import type { FightingFighter } from "./fight-state";
import { blend, limitToShare } from "./number-ranges";

// Working out which way to go. Why a fighter wants to move is decided elsewhere.

export type DirectionThreat = { position: Point; threat: number; isOnMind: boolean };

const lookAheadDistance = 70;
const directionCount = 16;
const comfortableRoomToEdge = 60;
const bodyClearance = 45;

export type RetreatDirection = {
  heading: number;
  // How much the direction gains on the opponents, from -1 (straight at them) to 1 (straight away).
  gain: number;
};

// Compares directions all the way round. Good judgement sees the wall coming and thinks about every
// opponent; poor judgement only wants to get away from the one on the fighter's mind.
export function chooseRetreatDirection(
  fighter: FightingFighter,
  threats: DirectionThreat[],
  judgement: number,
): RetreatDirection {
  const currentHeading = fighter.activity.movement?.heading ?? null;
  let best: RetreatDirection = { heading: 0, gain: -1 };
  let bestScore = -Infinity;
  for (let index = 0; index < directionCount; index += 1) {
    const heading = (index / directionCount) * Math.PI * 2;
    const intended = movePoint(fighter.position, heading, lookAheadDistance);
    const reached = keepInsideArena(intended);
    const gain = measureGain(fighter.position, reached, threats, judgement);
    const expectedGain = blend(
      measureGain(fighter.position, intended, threats, judgement),
      gain,
      judgement,
    );
    const crowding = 1 - limitToShare(measureRoomToEdge(reached) / comfortableRoomToEdge);
    const steadiness =
      currentHeading === null ? 0 : Math.max(0, Math.cos(heading - currentHeading)) * 0.25;
    const score =
      expectedGain -
      judgement * 0.45 * crowding -
      measureBlocking(fighter.position, reached, threats) * (0.2 + judgement) +
      steadiness;
    if (score <= bestScore) continue;
    bestScore = score;
    best = { heading, gain };
  }
  return best;
}

// Where a clever fighter would like to stand: with everybody on one side, some room to each of them,
// and nobody on the way there.
export function chooseHeadingToBetterPosition(
  { position, activity }: FightingFighter,
  opponents: Point[],
): number {
  const currentHeading = activity.movement?.heading ?? null;
  let bestHeading = 0;
  let bestScore = -Infinity;
  for (const place of vantagePoints) {
    const travel = measureDistance(position, place);
    if (travel < 15) continue;
    const heading = Math.atan2(place.y - position.y, place.x - position.x);
    const nearestOpponent = Math.min(...opponents.map((other) => measureDistance(other, place)));
    const steadiness =
      currentHeading === null ? 0 : Math.max(0, Math.cos(heading - currentHeading)) * 0.3;
    const score =
      -measureStandingBetween(place, opponents) * 2 +
      limitToShare(nearestOpponent / comfortableDistance) * 1.2 -
      travel / 500 -
      measureCrowdingOnTheWay(position, place, opponents) * 1.5 +
      steadiness;
    if (score <= bestScore) continue;
    bestScore = score;
    bestHeading = heading;
  }
  return bestHeading;
}

const comfortableDistance = 150;
const vantagePoints: Point[] = [60, 170, 280, 392, 504, 614, 724].flatMap((x) =>
  [60, 120, 178, 236, 300].map((y) => keepInsideArena({ x, y })),
);

// From 0, with everybody on one side, to 1, with somebody right up close on either side. Fighters
// only see one side at a time, so this is what lets others come up behind them.
export function measureStandingBetween(place: Point, opponents: Point[]): number {
  let nearnessOnLeft = 0;
  let nearnessOnRight = 0;
  for (const opponent of opponents) {
    const nearness = 1 - limitToShare(measureDistance(place, opponent) / 450);
    if (opponent.x < place.x) nearnessOnLeft = Math.max(nearnessOnLeft, nearness);
    else nearnessOnRight = Math.max(nearnessOnRight, nearness);
  }
  return Math.min(nearnessOnLeft, nearnessOnRight);
}

function measureCrowdingOnTheWay(from: Point, to: Point, opponents: Point[]): number {
  const length = Math.max(1, measureDistance(from, to));
  let crowding = 0;
  for (const opponent of opponents) {
    const share = limitToShare(
      ((opponent.x - from.x) * (to.x - from.x) + (opponent.y - from.y) * (to.y - from.y)) /
        length ** 2,
    );
    // Somebody behind the first step is being left, not passed.
    if (share === 0) continue;
    const passingPoint = {
      x: from.x + (to.x - from.x) * share,
      y: from.y + (to.y - from.y) * share,
    };
    crowding = Math.max(crowding, 1 - limitToShare(measureDistance(opponent, passingPoint) / 90));
  }
  return crowding;
}

// Into the thick of it: the middle of everybody, or of the arena when nobody is known.
export function readHeadingToTheMiddle({ x, y }: Point, opponents: Point[]): number {
  const middle =
    opponents.length === 0
      ? arenaCentre
      : {
          x: opponents.reduce((sum, opponent) => sum + opponent.x, 0) / opponents.length,
          y: opponents.reduce((sum, opponent) => sum + opponent.y, 0) / opponents.length,
        };
  return Math.atan2(middle.y - y, middle.x - x);
}

export function movePoint({ x, y }: Point, heading: number, distance: number): Point {
  return { x: x + Math.cos(heading) * distance, y: y + Math.sin(heading) * distance };
}

function measureGain(
  from: Point,
  to: Point,
  threats: DirectionThreat[],
  judgement: number,
): number {
  let gain = 0;
  let totalWeight = 0;
  for (const { position, threat, isOnMind } of threats) {
    const weight = (isOnMind ? 1 : judgement) * Math.max(0.05, threat);
    const change = measureDistance(to, position) - measureDistance(from, position);
    gain += weight * (change / lookAheadDistance);
    totalWeight += weight;
  }
  return totalWeight === 0 ? 0 : gain / totalWeight;
}

// How much somebody stands in the way, from 0 to 1.
function measureBlocking(from: Point, to: Point, threats: DirectionThreat[]): number {
  const halfWay = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  let blocking = 0;
  for (const { position } of threats) {
    const isMovingCloser = measureDistance(to, position) < measureDistance(from, position);
    if (!isMovingCloser) continue;
    const clearance = Math.min(measureDistance(halfWay, position), measureDistance(to, position));
    blocking = Math.max(blocking, 1 - limitToShare(clearance / bodyClearance));
  }
  return blocking;
}
