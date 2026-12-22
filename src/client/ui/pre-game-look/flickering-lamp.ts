import { playNowAndThen, type Sequence } from "./play-now-and-then";
import type { MovingScenery } from "./rain/rain-scene";

// How bright the lamp is, from 0 to 1, as its tube fails and catches again.
const lampFlickers: Sequence[] = [
  [
    [0, 0.44],
    [80, 0.98],
    [159, 0.06],
    [283, 0.86],
    [410, 0.59],
    [493, 1],
  ],
  [
    [0, 0.18],
    [126, 0.7],
    [199, 0.12],
    [280, 0.96],
    [470, 0.8],
    [610, 1],
  ],
  [
    [0, 0.62],
    [130, 0.31],
    [230, 1],
  ],
];

export type FlickeringLamp = MovingScenery & {
  showOn(unlitScene: HTMLElement): void;
};

// A lamp that is lit nearly all of the time. Darkness is a picture of the scene with the lamp off,
// laid over the lit one. Until it has that picture the lamp stays lit, so the rain it lights never
// dims on its own.
export function createFlickeringLamp(): FlickeringLamp {
  const flicker = playNowAndThen({
    sequences: lampFlickers,
    restingValue: 1,
    shortestRest: 2400,
    longestRest: 6000,
  });
  let unlitScene: HTMLElement | undefined;
  let shownBrightness = 1;

  function show(brightness: number): void {
    if (unlitScene === undefined || brightness === shownBrightness) return;
    unlitScene.style.opacity = String(1 - brightness);
    shownBrightness = brightness;
  }

  function showOn(element: HTMLElement): void {
    unlitScene = element;
  }

  function move(milliseconds: number): number {
    if (unlitScene === undefined) return 1;
    show(flicker.advance(milliseconds));
    return shownBrightness;
  }

  function rest(): void {
    flicker.rest();
    show(1);
  }

  return { move, rest, showOn };
}
