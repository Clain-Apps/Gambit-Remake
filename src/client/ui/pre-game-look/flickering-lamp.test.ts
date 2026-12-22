import { afterEach, expect, it, vi } from "vitest";
import { createFlickeringLamp } from "./flickering-lamp";

function createUnlitScene(): HTMLElement {
  return { style: { opacity: "0" } } as HTMLElement;
}

afterEach(() => vi.restoreAllMocks());

it("stays lit until it has a picture of the dark to show", () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const lamp = createFlickeringLamp();
  expect(lamp.move(2500)).toBe(1);
});

it("shows as much of the dark as it tells the rain", () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const lamp = createFlickeringLamp();
  const unlitScene = createUnlitScene();
  lamp.showOn(unlitScene);
  expect(lamp.move(2400)).toBe(0.44);
  expect(Number(unlitScene.style.opacity)).toBeCloseTo(0.56);

  lamp.rest();
  expect(unlitScene.style.opacity).toBe("0");
});

it("is fully lit about nine tenths of the time", () => {
  const lamp = createFlickeringLamp();
  lamp.showOn(createUnlitScene());
  const frames = Array.from({ length: 60_000 }, () => lamp.move(16));
  const shareLit = frames.filter((brightness) => brightness === 1).length / frames.length;
  expect(shareLit).toBeGreaterThan(0.85);
  expect(shareLit).toBeLessThan(0.95);
});
