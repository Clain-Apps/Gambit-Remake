import { describe, expect, it } from "vitest";
import { sampleLooks } from "@/client/ui/dev-dashboard/sample-looks";
import { fighterGenerations } from "@/shared-types/game/fighter-look";
import { arenaCentre, findEdges, keepInsideArena, type Point } from "@/fight-simulation/arena";
import { measureLyingBody } from "../fall-inside-cage";
import { venueNames, type VenueName } from "./fight-venues";
import { keepBodyOnFloor, type BodyReach } from "./keep-body-on-floor";
import {
  measureScaleOnFloor,
  placeOnPaintedFloor,
  readFloorCorners,
} from "./place-on-painted-floor";

// Everywhere a fight lets somebody stand, right up to the fence.
const placesToFall: Point[] = [];
for (let x = 0; x <= 800; x += 20) {
  for (let y = 0; y <= 360; y += 20) placesToFall.push(keepInsideArena({ x, y }));
}

// The least room between any corner of the body and any side of the fence.
function measureRoomToFence(venue: VenueName, feet: Point, reach: BodyReach): number {
  const scale = measureScaleOnFloor(venue, feet.y);
  const corners = [-reach.left, reach.right].flatMap((across) =>
    [0, reach.up].map((up) => ({ x: feet.x + across * scale, y: feet.y + up * scale })),
  );
  return Math.min(
    ...findEdges(readFloorCorners(venue)).flatMap(({ corner, inwards }) =>
      corners.map(({ x, y }) => (x - corner.x) * inwards.x + (y - corner.y) * inwards.y),
    ),
  );
}

describe.each(venueNames)("somebody knocked out in the %s", (venue) => {
  it.each(fighterGenerations)("lies inside the fence, drawn as %s", (generation) => {
    for (const facing of ["left", "right"] as const) {
      const reach = measureLyingBody({ ...sampleLooks.Strong, generation }, facing);
      const rooms = placesToFall.map((place) => {
        const feet = placeOnPaintedFloor(venue, place);
        return measureRoomToFence(venue, keepBodyOnFloor(venue, feet, reach), reach);
      });
      expect(Math.min(...rooms)).toBeGreaterThan(3);
    }
  });

  it("stays where they fell when there is room", () => {
    const feet = placeOnPaintedFloor(venue, arenaCentre);
    const reach = measureLyingBody(sampleLooks.Average, "right");
    expect(keepBodyOnFloor(venue, feet, reach)).toEqual(feet);
  });
});
