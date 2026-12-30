import { expect, it } from "vitest";
import { flyDroplet, heaves, readDroplets } from "./vomit-droplets";

it("brings nothing up before the first retch", () => {
  expect(readDroplets(heaves[0].from - 0.01)).toEqual([]);
});

it("throws drops forwards from the mouth and leaves them lying on the floor", () => {
  const [droplet] = readDroplets(heaves[0].from + 2);
  const { position, isOnFloor } = flyDroplet(
    droplet,
    { x: 0, y: 1, z: 0.4 },
    { x: 0, y: -0.5, z: 0.9 },
  );
  expect(isOnFloor).toBe(true);
  expect(position.y).toBeCloseTo(0);
  expect(position.z).toBeGreaterThan(0.4);
});
