import { keepInsideArena, measureDistance, movePoint, type Point } from "./arena";
import { maximumEnergy, readCapabilities, readPace } from "./fighter-capabilities";
import {
  isTooClose,
  isWithinReach,
  measureStrikingDistance,
  readBody,
  readSideOf,
} from "./fighter-reach";
import {
  listStandingFighters,
  type FightingFighter,
  type FightState,
  type Movement,
  type RememberedOpponent,
} from "./fight-state";
import { limit } from "./number-ranges";

// Everybody moves at once, from where they all stood before, so nobody gains from being listed first.
export function moveFighters(state: FightState, milliseconds: number): void {
  const steps = listStandingFighters(state).flatMap((fighter) => {
    const movement =
      fighter.activity.name === "attack" ? followTarget(fighter) : fighter.activity.movement;
    return movement === null ? [] : [{ fighter, movement }];
  });
  const destinations = steps.map(({ fighter, movement }) =>
    fighter.activity.name === "attack"
      ? followThrough(fighter, movement, milliseconds, state.now)
      : findNextPosition(fighter, movement, milliseconds, state.now),
  );
  steps.forEach(({ fighter, movement }, index) => {
    const destination = destinations[index];
    // Nobody turns in the middle of a swing.
    if (fighter.activity.name !== "attack") {
      fighter.facing = chooseFacing(fighter, movement, destination);
    }
    fighter.position = destination;
    const { energyPerSecond } = readPace(fighter, movement.pace, state.now);
    const energyUsed = (energyPerSecond * milliseconds) / 1000;
    fighter.energy = limit(fighter.energy - energyUsed, 0, maximumEnergy);
    // A swing is not cut short by getting there.
    const isMoving = fighter.activity.name === "move";
    if (isMoving && isApproaching(movement) && hasArrived(fighter, movement)) {
      fighter.activity.stageEndsAt = state.now;
    }
  });
}

// An attacker keeps coming while they swing, so that somebody backing away from them is only safe if
// they are quick enough. The step is over once the blow has arrived.
function followTarget({ activity }: FightingFighter): Movement | null {
  const isStillSwinging = activity.stages.some(({ strike }) => strike !== undefined);
  if (!isStillSwinging || activity.targetId === null) return null;
  return { action: "approach", pace: "swinging", heading: 0, opponentId: activity.targetId };
}

function findNextPosition(
  fighter: FightingFighter,
  movement: Movement,
  milliseconds: number,
  now: number,
): Point {
  const { unitsPerSecond } = readPace(fighter, movement.pace, now);
  const distance = (unitsPerSecond * milliseconds) / 1000;
  if (!isApproaching(movement) && movement.action !== "make-room") {
    return keepInsideArena(movePoint(fighter.position, movement.heading, distance));
  }
  const opponent = fighter.memory.get(movement.opponentId ?? "");
  if (opponent === undefined) return fighter.position;
  const destination =
    movement.action === "make-room"
      ? findSideBySidePosition(fighter, opponent)
      : findAttackingPosition(fighter, opponent, now);
  if (measureDistance(fighter.position, destination) <= distance) return destination;
  movement.heading = Math.atan2(
    destination.y - fighter.position.y,
    destination.x - fighter.position.x,
  );
  return movePoint(fighter.position, movement.heading, distance);
}

// Straight in behind the blow, from the side they are already on, and never closer than side by side.
function followThrough(
  fighter: FightingFighter,
  { opponentId, pace }: Movement,
  milliseconds: number,
  now: number,
): Point {
  const opponent = fighter.memory.get(opponentId ?? "");
  if (opponent === undefined || isWithinStride(fighter, opponent)) return fighter.position;
  const destination = findSideBySidePosition(fighter, opponent);
  const distance = (readPace(fighter, pace, now).unitsPerSecond * milliseconds) / 1000;
  if (measureDistance(fighter.position, destination) <= distance) return destination;
  const heading = Math.atan2(
    destination.y - fighter.position.y,
    destination.x - fighter.position.x,
  );
  return movePoint(fighter.position, heading, distance);
}

function isWithinStride(fighter: FightingFighter, opponent: RememberedOpponent): boolean {
  const across = Math.abs(opponent.position.x - fighter.position.x);
  const upAndDown = Math.abs(opponent.position.y - fighter.position.y);
  return across <= measureStrikingDistance(readBody(fighter), opponent) && upAndDown < 4;
}

// Level with the opponent at striking distance: on the nearer side, unless the fence leaves no room
// there.
function findSideBySidePosition(fighter: FightingFighter, opponent: RememberedOpponent): Point {
  const distance = measureStrikingDistance(readBody(fighter), opponent);
  const nearerSide = fighter.position.x < opponent.position.x ? -1 : 1;
  const [nearer, further] = [nearerSide, -nearerSide].map((side) =>
    keepInsideArena({ x: opponent.position.x + side * distance, y: opponent.position.y }),
  );
  return isTooClose({ ...readBody(fighter), position: nearer }, opponent) ? further : nearer;
}

// The nearest side of the opponent, unless a clever fighter can get behind somebody who is busy.
function findAttackingPosition(
  fighter: FightingFighter,
  opponent: RememberedOpponent,
  now: number,
): Point {
  const { judgement } = readCapabilities(fighter, now);
  const distance = measureStrikingDistance(readBody(fighter), opponent);
  const isDistracted = opponent.targetId !== fighter.id;
  const sides = [-1, 1].map((side) => {
    const position = keepInsideArena({
      x: opponent.position.x + side * distance,
      y: opponent.position.y,
    });
    const isBehind = (side === -1) === (opponent.facing === "right");
    const worthOfSide = isDistracted && isBehind ? judgement * 70 : 0;
    return { position, cost: measureDistance(fighter.position, position) - worthOfSide };
  });
  return sides[0].cost < sides[1].cost ? sides[0].position : sides[1].position;
}

function isApproaching({ action }: Movement): boolean {
  return action === "approach" || action === "charge";
}

function hasArrived(fighter: FightingFighter, { opponentId }: Movement): boolean {
  const opponent = fighter.memory.get(opponentId ?? "");
  if (opponent === undefined) return false;
  const body = readBody(fighter);
  return isWithinReach(body, opponent) && !isTooClose(body, opponent);
}

// Backing away keeps the guard up and the eyes on the opponent. Everybody else looks ahead.
function chooseFacing(
  fighter: FightingFighter,
  { action, opponentId }: Movement,
  destination: Point,
) {
  if (action === "back-away" || action === "make-room") {
    const opponent = fighter.memory.get(opponentId ?? "");
    return opponent ? readSideOf(fighter.position, opponent.position) : fighter.facing;
  }
  const across = destination.x - fighter.position.x;
  if (Math.abs(across) < 0.05) return fighter.facing;
  return across < 0 ? "left" : "right";
}
