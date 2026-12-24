import { arenaCorners, type Point } from "@/fight-simulation/arena";
import type { VenueName } from "./fight-venues";

// How large a venue's picture is drawn, in the units of the arena. This makes its floor about as wide
// as the arena, so that fighters fit the room.
export const venueSize = { width: 860, height: 484 };

const paintedSize = { width: 1672, height: 941 };

// The two sides of a floor, each from its nearest corner to its farthest.
type FloorSides = { left: Point[]; right: Point[] };

const arenaSides: FloorSides = {
  left: [6, 7, 0, 1].map((index) => arenaCorners[index]),
  right: [5, 4, 3, 2].map((index) => arenaCorners[index]),
};

const paintedFloors: Record<VenueName, FloorSides> = {
  "boiler-room": {
    left: [readPixel(450, 853), readPixel(72, 567), readPixel(222, 378), readPixel(555, 277)],
    right: [readPixel(1220, 853), readPixel(1602, 567), readPixel(1450, 378), readPixel(1118, 277)],
  },
  "bookmakers-vault": {
    left: [readPixel(445, 852), readPixel(47, 623), readPixel(105, 383), readPixel(512, 221)],
    right: [readPixel(1224, 852), readPixel(1625, 623), readPixel(1567, 383), readPixel(1155, 221)],
  },
};

// Where a spot in the arena is in the picture of a venue. The painted floors have other proportions
// than the arena, so each row of the arena is stretched to fit the same row of the floor. Whoever
// stands at the edge of the arena stands at the fence, and level fighters stay level.
export function placeOnPaintedFloor(venue: VenueName, { x, y }: Point): Point {
  const paintedFloor = paintedFloors[venue];
  const arenaLeft = readAcross(arenaSides.left, y);
  const arenaRight = readAcross(arenaSides.right, y);
  const shareAcross = (x - arenaLeft) / (arenaRight - arenaLeft);

  const paintedY = interpolate(
    arenaSides.left.map((corner, index) => ({ from: corner.y, to: paintedFloor.left[index].y })),
    y,
  );
  const paintedLeft = readAcross(paintedFloor.left, paintedY);
  const paintedRight = readAcross(paintedFloor.right, paintedY);
  return { x: paintedLeft + (paintedRight - paintedLeft) * shareAcross, y: paintedY };
}

// Turns a pixel of the picture, counted from its top, into arena units, counted from its bottom.
function readPixel(pixelX: number, pixelY: number): Point {
  return {
    x: (pixelX / paintedSize.width) * venueSize.width,
    y: (1 - pixelY / paintedSize.height) * venueSize.height,
  };
}

function readAcross(side: Point[], y: number): number {
  return interpolate(
    side.map((corner) => ({ from: corner.y, to: corner.x })),
    y,
  );
}

function interpolate(steps: { from: number; to: number }[], value: number): number {
  const nextIndex = steps.findIndex(({ from }, index) => index > 0 && value <= from);
  const next = steps.at(nextIndex)!;
  const previous = steps.at(nextIndex === -1 ? -2 : nextIndex - 1)!;
  const share = (value - previous.from) / (next.from - previous.from);
  return previous.to + (next.to - previous.to) * share;
}
