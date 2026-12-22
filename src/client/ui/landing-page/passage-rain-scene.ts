import { fadeBetween, type RainScene } from "@/client/ui/pre-game-look/rain/rain-scene";

// Measured on passage-on.webp, which is 941 pixels wide.
const drawnWidth = 941;

// The beam of the lamp over the way in. It starts under the shade, and widens as it falls.
function measureLampBeam(x: number, y: number): number {
  const across = (x - 667) / (129 + Math.max(0, y - 430) * 0.18);
  const down = (y - 635) / 325;
  return 1.65 * Math.exp(-(across * across + down * down)) * fadeBetween(430, 492, y);
}

// The passage has a roof, so there is no far rain in it.
const passage = { left: 490, top: 635, right: 822, bottom: 1240 };
const passageEdge = 14;

function showOutsidePassage(x: number, y: number): number {
  const isLevelWithPassage =
    fadeBetween(passage.top - passageEdge, passage.top, y) *
    (1 - fadeBetween(passage.bottom, passage.bottom + passageEdge, y));
  const isBetweenItsWalls =
    fadeBetween(passage.left - passageEdge, passage.left, x) *
    (1 - fadeBetween(passage.right, passage.right + passageEdge, x));
  return 1 - isLevelWithPassage * isBetweenItsWalls;
}

export function describePassageRain(artworkWidth: number): RainScene {
  const scale = artworkWidth / drawnWidth;
  return {
    lights: [],
    measureFlickeringLight: (x, y) => measureLampBeam(x / scale, y / scale),
    // It rains across the whole screen, past the edges of the artwork too.
    farRainArea: { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity },
    showFarRain: (x, y) => showOutsidePassage(x / scale, y / scale),
  };
}
