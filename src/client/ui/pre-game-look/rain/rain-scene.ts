import type { Area } from "./falling-drops";

// A soft oval of light, where rain shows up more. All of a scene is in the artwork's own pixels, so
// the light stays on its lamps however the artwork is cropped.
export type Light = {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  strength: number;
};

export type RainScene = {
  lights: Light[];
  // Light from a lamp that flickers, when it is at its brightest.
  measureFlickeringLight?(x: number, y: number): number;
  // The part of the artwork where the far rain falls.
  farRainArea: Area;
  // How much of the far rain shows at a point, from 0 to 1. Solid walls hide it.
  showFarRain(x: number, y: number): number;
};

// Anything else that moves in the scene. It shares the rain's frames.
export type MovingScenery = {
  // Returns how bright the flickering lamp is now, from 0 to 1.
  move(milliseconds: number): number;
  // For players who would rather nothing moved: the lamp lit, and everybody still.
  rest(): void;
};

const lightInShadow = 0.75;
const brightestLight = 1.9;

export function measureLight(lights: Light[], x: number, y: number): number {
  let light = lightInShadow;
  for (const { x: lightX, y: lightY, radiusX, radiusY, strength } of lights) {
    const across = (x - lightX) / radiusX;
    const down = (y - lightY) / radiusY;
    light += strength * Math.exp(-(across * across + down * down));
  }
  return Math.min(light, brightestLight);
}

// From 0 at the start to 1 at the end, easing in and out.
export function fadeBetween(start: number, end: number, position: number): number {
  const share = Math.min(Math.max((position - start) / (end - start), 0), 1);
  return share * share * (3 - 2 * share);
}
