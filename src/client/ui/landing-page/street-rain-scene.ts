import { fadeBetween, type RainScene } from "@/client/ui/pre-game-look/rain/rain-scene";

// Measured on steel-door.webp, which is 731 pixels wide. It hangs below the top of the scene, by the
// same share of its height as in landing-page.module.scss.
const drawnWidth = 731;
const shareAboveDoor = 0.09;

export function describeStreetRain(sceneWidth: number, sceneHeight: number): RainScene {
  const scale = sceneWidth / drawnWidth;
  const doorTop = sceneHeight * shareAboveDoor;
  const ground = doorTop + 560 * scale;
  return {
    lights: [
      // The lamp over the door, and what it throws down the wall
      {
        x: 448 * scale,
        y: doorTop + 60 * scale,
        radiusX: 90 * scale,
        radiusY: 80 * scale,
        strength: 0.7,
      },
      {
        x: 445 * scale,
        y: doorTop + 170 * scale,
        radiusX: 190 * scale,
        radiusY: 170 * scale,
        strength: 0.7,
      },
    ],
    farRainArea: { left: 0, top: 0, right: sceneWidth, bottom: ground },
    showFarRain: (_x, y) => 1 - fadeBetween(ground - 120 * scale, ground, y),
  };
}
