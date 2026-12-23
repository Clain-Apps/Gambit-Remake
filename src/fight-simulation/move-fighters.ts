import { keepInsideArena, measureDistance, type Point } from "./arena";
import { movePoint } from "./choose-direction";
import { maximumEnergy, readCapabilities, readPace } from "./fighter-capabilities";
import { isWithinReach, measureStrikingDistance, readBody, readSideOf } from "./fighter-reach";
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
    const { movement } = fighter.activity;
    return movement === null ? [] : [{ fighter, movement }];
  });
  const destinations = steps.map(({ fighter, movement }) =>
    findNextPosition(fighter, movement, milliseconds, state.now),
  );
  steps.forEach(({ fighter, movement }, index) => {
    const destination = destinations[index];
    fighter.facing = chooseFacing(fighter, movement, destination);
    fighter.position = destination;
    const { energyPerSecond } = readPace(fighter, movement.pace, state.now);
    const energyUsed = (energyPerSecond * milliseconds) / 1000;
    fighter.energy = limit(fighter.energy - energyUsed, 0, maximumEnergy);
    if (isApproaching(movement) && hasArrived(fighter, movement)) {
      fighter.activity.stageEndsAt = state.now;
    }
  });
}

function findNextPosition(
  fighter: FightingFighter,
  movement: Movement,
  milliseconds: number,
  now: number,
): Point {
  const { unitsPerSecond } = readPace(fighter, movement.pace, now);
  const distance = (unitsPerSecond * milliseconds) / 1000;
  if (!isApproaching(movement)) {
    return keepInsideArena(movePoint(fighter.position, movement.heading, distance));
  }
  const opponent = fighter.memory.get(movement.opponentId ?? "");
  if (opponent === undefined) return fighter.position;
  const destination = findAttackingPosition(fighter, opponent, now);
  if (measureDistance(fighter.position, destination) <= distance) return destination;
  movement.heading = Math.atan2(
    destination.y - fighter.position.y,
    destination.x - fighter.position.x,
  );
  return movePoint(fighter.position, movement.heading, distance);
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
  return opponent !== undefined && isWithinReach(readBody(fighter), opponent);
}

// Backing away keeps the guard up and the eyes on the opponent. Everybody else looks ahead.
function chooseFacing(
  fighter: FightingFighter,
  { action, opponentId }: Movement,
  destination: Point,
) {
  if (action === "back-away") {
    const opponent = fighter.memory.get(opponentId ?? "");
    return opponent ? readSideOf(fighter.position, opponent.position) : fighter.facing;
  }
  const across = destination.x - fighter.position.x;
  if (Math.abs(across) < 0.05) return fighter.facing;
  return across < 0 ? "left" : "right";
}
