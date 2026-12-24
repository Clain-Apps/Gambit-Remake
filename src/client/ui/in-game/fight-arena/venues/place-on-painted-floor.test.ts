import { describe, expect, it } from "vitest";
import { arenaCentre, arenaCorners, measureDistance } from "@/fight-simulation/arena";
import { chooseVenueForWeek, venueNames } from "./fight-venues";
import { readPixel, venueSize } from "./painted-pixels";
import { measureScaleOnFloor, placeOnPaintedFloor } from "./place-on-painted-floor";

describe.each(venueNames)("the floor of the %s", (venue) => {
  it("keeps every corner of the arena inside the picture", () => {
    for (const corner of arenaCorners) {
      const { x, y } = placeOnPaintedFloor(venue, corner);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(venueSize.width);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(venueSize.height);
    }
  });

  it("puts the middle of the arena in the middle of the room", () => {
    expect(placeOnPaintedFloor(venue, arenaCentre).x).toBeCloseTo(venueSize.width / 2, -1);
  });

  it("keeps level fighters level, and nearer fighters nearer", () => {
    const left = placeOnPaintedFloor(venue, { x: 200, y: 150 });
    const right = placeOnPaintedFloor(venue, { x: 500, y: 150 });
    const farther = placeOnPaintedFloor(venue, { x: 200, y: 200 });
    expect(left.y).toBe(right.y);
    expect(left.x).toBeLessThan(right.x);
    expect(farther.y).toBeGreaterThan(left.y);
  });

  it("makes everybody a little smaller the farther away they stand", () => {
    const [nearest, middle, farthest] = [0, 177.5, 355].map((y) =>
      measureScaleOnFloor(venue, placeOnPaintedFloor(venue, { x: 392, y }).y),
    );
    expect(nearest).toBeGreaterThan(middle);
    expect(middle).toBeGreaterThan(farthest);
    expect((nearest + farthest) / 2).toBeCloseTo(1);
    // Any stronger, and they look like giants in front and dwarfs at the back.
    expect(farthest / nearest).toBeGreaterThan(0.7);
    expect(farthest / nearest).toBeLessThan(0.75);
  });
});

it("moves the fight to the other venue every week", () => {
  expect([1, 2, 3].map(chooseVenueForWeek)).toEqual([
    "bookies-cellar",
    "under-the-alley",
    "bookies-cellar",
  ]);
});

// Clockwise from the left, like the corners of the arena.
it.each([
  {
    venue: "bookies-cellar" as const,
    pixels: [
      [304, 529],
      [579, 441],
      [1064, 441],
      [1360, 529],
      [1560, 633],
      [1330, 875],
      [342, 875],
      [100, 633],
    ],
  },
  {
    venue: "under-the-alley" as const,
    pixels: [
      [237, 544],
      [558, 439],
      [1101, 439],
      [1426, 544],
      [1627, 639],
      [1377, 876],
      [295, 876],
      [42, 639],
    ],
  },
])("puts all eight corners at the painted fence of the $venue", ({ venue, pixels }) => {
  arenaCorners.forEach((corner, index) => {
    const placed = placeOnPaintedFloor(venue, corner);
    const painted = readPixel(pixels[index][0], pixels[index][1]);
    // The far right corner of the arena is a little higher than its left one, which moves it along
    // the fence. The others fit exactly.
    expect(measureDistance(placed, painted)).toBeLessThan(index === 3 ? 8 : 0.01);
  });
});
