import { describe, expect, it } from "vitest";
import { arenaCentre, arenaCorners } from "@/fight-simulation/arena";
import { chooseVenueForWeek, venueNames } from "./fight-venues";
import { placeOnPaintedFloor, venueSize } from "./place-on-painted-floor";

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
});

it("moves the fight to the other venue every week", () => {
  expect([1, 2, 3].map(chooseVenueForWeek)).toEqual([
    "boiler-room",
    "bookmakers-vault",
    "boiler-room",
  ]);
});
