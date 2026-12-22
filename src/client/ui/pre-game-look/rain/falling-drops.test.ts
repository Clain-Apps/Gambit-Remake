import { expect, it } from "vitest";
import { countDrops, createDrop, isNear, moveDrop, rainDepths } from "./falling-drops";

const phone = { left: 0, top: 0, right: 390, bottom: 844 };
const windSlope = Math.tan((6 * Math.PI) / 180);

it("grows the number of drops with the screen, up to a limit", () => {
  expect(rainDepths.map((depth) => countDrops(depth, 390 * 844))).toEqual([65, 42, 6]);
  expect(countDrops("mid", (390 * 844) / 2)).toBe(21);
  expect(countDrops("far", 390 * 844 * 50)).toBe(130);
  expect(countDrops("far", 0)).toBe(0);
});

it("makes faster drops longer", () => {
  const drops = Array.from({ length: 50 }, () => createDrop("mid", phone));
  const bySpeed = drops.toSorted((one, other) => one.speed - other.speed);
  const byLength = drops.toSorted((one, other) => one.length - other.length);
  expect(bySpeed).toEqual(byLength);
});

it("keeps rain falling evenly over the whole area, with drops starting again on their own", () => {
  const drops = Array.from({ length: 300 }, () => createDrop("far", phone));
  let mostRestartsAtOnce = 0;
  for (let frame = 0; frame < 1200; frame += 1) {
    let restarts = 0;
    for (const drop of drops) {
      const heightBefore = drop.y;
      moveDrop(drop, "far", phone, 1 / 60, windSlope);
      if (drop.y < heightBefore) restarts += 1;
    }
    mostRestartsAtOnce = Math.max(mostRestartsAtOnce, restarts);
  }
  expect(drops.every((drop) => isNear(drop, phone))).toBe(true);
  expect(mostRestartsAtOnce).toBeLessThan(20);

  const inTopRight = drops.filter(({ x, y }) => x > 195 && y < 422).length;
  const inBottomLeft = drops.filter(({ x, y }) => x < 195 && y > 422).length;
  expect(inTopRight).toBeGreaterThan(40);
  expect(inBottomLeft).toBeGreaterThan(40);
});
