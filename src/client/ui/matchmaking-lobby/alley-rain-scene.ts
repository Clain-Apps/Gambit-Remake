import { fadeBetween, type RainScene } from "@/client/ui/pre-game-look/rain/rain-scene";

// Measured on alley.webp, which is 898 pixels wide.
const drawnWidth = 898;
const lights = [
  // The row of small lamps leading away
  { x: 415, y: 640, radiusX: 48, radiusY: 75, strength: 0.6 },
  { x: 392, y: 785, radiusX: 55, radiusY: 90, strength: 0.7 },
  { x: 450, y: 830, radiusX: 38, radiusY: 50, strength: 0.5 },
  // The pink sign on the tower, and the glow of the city
  { x: 635, y: 540, radiusX: 45, radiusY: 75, strength: 0.4 },
  { x: 590, y: 720, radiusX: 110, radiusY: 160, strength: 0.4 },
  // The open door on the right
  { x: 845, y: 830, radiusX: 110, radiusY: 210, strength: 0.8 },
];

// The beam of the teal lamp on the left, which widens as it falls. It starts under the shade.
function measureLampBeam(x: number, y: number): number {
  const across = (x - 148) / (52 + Math.max(0, y - 560) * 0.32);
  const down = (y - 666) / 172;
  return 1.7 * Math.exp(-(across * across + down * down)) * fadeBetween(522, 568, y);
}

// The gap between the buildings, from the sky down to the far end of the alley.
const openAir = [
  { y: 0, left: 350, right: 770 },
  { y: 260, left: 405, right: 700 },
  { y: 480, left: 425, right: 655 },
  { y: 600, left: 445, right: 645 },
  { y: 900, left: 455, right: 645 },
];
const wallEdge = 22;
const groundFade = { start: 760, end: 900 };

export function describeAlleyRain(artworkWidth: number): RainScene {
  const scale = artworkWidth / drawnWidth;
  return {
    lights: lights.map(({ x, y, radiusX, radiusY, strength }) => ({
      x: x * scale,
      y: y * scale,
      radiusX: radiusX * scale,
      radiusY: radiusY * scale,
      strength,
    })),
    measureFlickeringLight: (x, y) => measureLampBeam(x / scale, y / scale),
    farRainArea: { left: 350 * scale, top: 0, right: 770 * scale, bottom: groundFade.end * scale },
    showFarRain: (x, y) => showInOpenAir(x / scale, y / scale),
  };
}

function showInOpenAir(x: number, y: number): number {
  const next = openAir.findIndex((level) => level.y > y);
  if (next === -1) return 0;
  const lower = openAir[next];
  const upper = openAir[Math.max(next - 1, 0)];
  const share = lower === upper ? 0 : (y - upper.y) / (lower.y - upper.y);
  const left = upper.left + (lower.left - upper.left) * share;
  const right = upper.right + (lower.right - upper.right) * share;
  return (
    fadeBetween(left, left + wallEdge, x) *
    (1 - fadeBetween(right - wallEdge, right, x)) *
    (1 - fadeBetween(groundFade.start, groundFade.end, y))
  );
}
