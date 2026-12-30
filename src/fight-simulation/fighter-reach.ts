import type { Facing } from "@/shared-types/game/fight-recording";
import type { Point } from "./arena";

// How far apart two fighters stand to trade blows, in arena units. It is the length of a drawn
// punch: any closer and fists pass through jaws. Every fighter is drawn equally tall, so every pair
// has the same reach.
export const strikingDistance = 84;
const reachAcross = 8;
const reachUpAndDown = 10;

type Body = { position: Point };

export function isWithinReach(one: Body, other: Body): boolean {
  const across = Math.abs(one.position.x - other.position.x);
  const upAndDown = Math.abs(one.position.y - other.position.y);
  return across <= strikingDistance + reachAcross && upAndDown <= reachUpAndDown;
}

// How much closer than striking distance two fighters may stand before there is no room to swing.
const closestForASwing = 8;

// Almost on top of each other. They step apart to side by side before trading blows.
export function isTooClose(one: Body, other: Body): boolean {
  const across = Math.abs(one.position.x - other.position.x);
  const upAndDown = Math.abs(one.position.y - other.position.y);
  return across < strikingDistance - closestForASwing && upAndDown <= reachUpAndDown;
}

// The open ground between two fighters, which is zero when they could trade blows.
export function measureGap(one: Body, other: Body): number {
  const across = Math.abs(one.position.x - other.position.x) - strikingDistance;
  return Math.hypot(Math.max(0, across), one.position.y - other.position.y);
}

// Closer than this, an opponent is right on top of them.
export const closeRangeDistance = 110;

export function readSideOf(from: Point, to: Point): Facing {
  return to.x < from.x ? "left" : "right";
}

export function turnRound(facing: Facing): Facing {
  return facing === "left" ? "right" : "left";
}

export function isFacing(from: Point, facing: Facing, to: Point): boolean {
  // Somebody straight above or below is in view whichever way a fighter faces.
  return Math.abs(to.x - from.x) < 4 || readSideOf(from, to) === facing;
}
