import { findEdges, type Point } from "@/fight-simulation/arena";
import type { VenueName } from "./fight-venues";
import { measureScaleOnFloor, readFloorCorners } from "./place-on-painted-floor";

// How far the picture of a lying body reaches from the fighter's feet, before distance makes it smaller.
export type BodyReach = { left: number; right: number; up: number };

// The fence has some thickness, so a body stops a little before the edge of the floor.
const gapToFence = 4;

// Being moved off one side can cross the next one near a corner, by less every time.
const passes = 12;

// The nearest spot for the feet where the whole lying body is on the floor, inside the fence.
export function keepBodyOnFloor(venue: VenueName, feet: Point, reach: BodyReach): Point {
  const edges = findEdges(readFloorCorners(venue));
  let { x, y } = feet;
  for (let pass = 0; pass < passes; pass += 1) {
    for (const { corner, inwards } of edges) {
      const scale = measureScaleOnFloor(venue, y);
      // The corner of the body that comes closest to this side of the fence.
      const closestX = x + (inwards.x > 0 ? -reach.left : reach.right) * scale;
      const closestY = y + (inwards.y > 0 ? 0 : reach.up) * scale;
      const room =
        (closestX - corner.x) * inwards.x + (closestY - corner.y) * inwards.y - gapToFence;
      if (room >= 0) continue;
      x -= inwards.x * room;
      y -= inwards.y * room;
    }
  }
  return { x, y };
}
