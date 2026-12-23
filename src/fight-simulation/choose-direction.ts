import { keepInsideArena, measureDistance, measureRoomToEdge, type Point } from "./arena";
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
