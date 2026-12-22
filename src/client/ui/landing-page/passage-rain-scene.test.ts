import { expect, it } from "vitest";
import { describePassageRain } from "./passage-rain-scene";

const drawnWidth = 941;

it("lights the rain under the lamp, and none above its shade", () => {
  const { measureFlickeringLight } = describePassageRain(drawnWidth);
  expect(measureFlickeringLight?.(667, 635)).toBeCloseTo(1.65);
  expect(measureFlickeringLight?.(667, 420)).toBe(0);
  expect(measureFlickeringLight?.(100, 635)).toBeCloseTo(0);
});

it("keeps the light on the lamp when the artwork is drawn smaller", () => {
  const { measureFlickeringLight } = describePassageRain(drawnWidth / 2);
  expect(measureFlickeringLight?.(667 / 2, 635 / 2)).toBeCloseTo(1.65);
});

it("keeps far rain out of the covered passage only", () => {
  const { showFarRain } = describePassageRain(drawnWidth);
  expect(showFarRain(650, 900)).toBe(0);
  expect(showFarRain(400, 900)).toBe(1);
  expect(showFarRain(650, 1400)).toBe(1);
  expect(showFarRain(-500, 900)).toBe(1);
});
