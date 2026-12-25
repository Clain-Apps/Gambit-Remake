import { arenaCorners, type Point } from "@/fight-simulation/arena";
import type { VenueName } from "./fight-venues";
import { readPixel } from "./painted-pixels";

// The two sides of a floor, each from its nearest corner to its farthest.
type FloorSides = { left: Point[]; right: Point[] };

const arenaSides: FloorSides = {
  left: [6, 7, 0, 1].map((index) => arenaCorners[index]),
  right: [5, 4, 3, 2].map((index) => arenaCorners[index]),
};

const paintedFloors: Record<VenueName, FloorSides> = {
  "bookies-cellar": {
    left: [readPixel(342, 875), readPixel(100, 633), readPixel(304, 529), readPixel(579, 441)],
    right: [readPixel(1330, 875), readPixel(1560, 633), readPixel(1360, 529), readPixel(1064, 441)],
  },
  "under-the-alley": {
    left: [readPixel(295, 876), readPixel(42, 639), readPixel(237, 544), readPixel(558, 439)],
    right: [readPixel(1377, 876), readPixel(1627, 639), readPixel(1426, 544), readPixel(1101, 439)],
  },
};

// Clockwise, like the corners of the arena.
export function readFloorCorners(venue: VenueName): Point[] {
  const { left, right } = paintedFloors[venue];
  return [...left, ...right.toReversed()];
}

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

// How large fighters look at the front and at the back of the floor. The posts of the painted fence are
// all equally high, and show how gently things shrink with distance. The edges of the floor are painted
// much steeper, and fighters who followed those looked like giants and dwarfs.
const scaleAtFront = 1.16;
const scaleAtBack = 0.84;

// How large to draw whoever stands this high in the picture: 1 in the middle of the floor.
export function measureScaleOnFloor(venue: VenueName, paintedY: number): number {
  const [front, , , back] = paintedFloors[venue].left;
  return interpolate(
    [
      { from: front.y, to: scaleAtFront },
      { from: back.y, to: scaleAtBack },
    ],
    paintedY,
  );
}

function readAcross(side: Point[], y: number): number {
  return interpolate(
    side.map((corner) => ({ from: corner.y, to: corner.x })),
    y,
  );
}

// The steps go from low to high.
export function interpolate(steps: { from: number; to: number }[], value: number): number {
  const nextIndex = steps.findIndex(({ from }, index) => index > 0 && value <= from);
  const next = steps.at(nextIndex)!;
  const previous = steps.at(nextIndex === -1 ? -2 : nextIndex - 1)!;
  const share = (value - previous.from) / (next.from - previous.from);
  return previous.to + (next.to - previous.to) * share;
}
