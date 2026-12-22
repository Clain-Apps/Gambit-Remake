// Where every raindrop is. Knows nothing about drawing. Lengths are in CSS pixels, and times in
// seconds.
export const rainDepths = ["far", "mid", "near"] as const;
export type RainDepth = (typeof rainDepths)[number];

export type Area = { left: number; top: number; right: number; bottom: number };
export type Drop = {
  x: number;
  y: number;
  width: number;
  length: number;
  speed: number;
  opacity: number;
};

type Range = readonly [smallest: number, largest: number];
type RainLook = { drops: number; width: Range; length: Range; speed: Range; opacity: Range };

// How many drops can be seen at once on a phone of 390 by 844. Widths and lengths include the clear
// space around each picture, and were chosen by eye.
const phoneArea = 390 * 844;
const looks: Record<RainDepth, RainLook> = {
  far: { drops: 65, width: [1.8, 2.6], length: [9, 17], speed: [300, 480], opacity: [0.26, 0.44] },
  mid: { drops: 42, width: [2.4, 3.4], length: [20, 36], speed: [600, 950], opacity: [0.34, 0.56] },
  near: { drops: 6, width: [4, 6], length: [40, 70], speed: [1150, 1650], opacity: [0.16, 0.28] },
};
const mostCrowding = 2;

export function countDrops(depth: RainDepth, visibleArea: number): number {
  return Math.round(looks[depth].drops * Math.min(visibleArea / phoneArea, mostCrowding));
}

export function createDrop(depth: RainDepth, area: Area): Drop {
  const drop: Drop = { x: 0, y: 0, width: 0, length: 0, speed: 0, opacity: 0 };
  giveNewLook(drop, depth);
  scatterDrop(drop, area);
  return drop;
}

export function scatterDrop(drop: Drop, area: Area): void {
  drop.x = pickBetween([area.left, area.right]);
  drop.y = pickBetween([area.top, area.bottom]);
}

// The wind blows to the left. A drop that leaves the area comes back as another one, on its own.
export function moveDrop(
  drop: Drop,
  depth: RainDepth,
  area: Area,
  seconds: number,
  windSlope: number,
): void {
  drop.y += drop.speed * seconds;
  drop.x -= drop.speed * seconds * windSlope;

  if (drop.y - drop.length / 2 > area.bottom) {
    giveNewLook(drop, depth);
    drop.x = pickBetween([area.left, area.right]);
    drop.y = area.top - drop.length * (0.5 + Math.random());
  } else if (drop.x + drop.length / 2 < area.left) {
    giveNewLook(drop, depth);
    drop.x = area.right + drop.length / 2;
  }
}

export function isNear(drop: Drop, area: Area): boolean {
  return (
    drop.x > area.left - drop.length &&
    drop.x < area.right + drop.length &&
    drop.y > area.top - drop.length * 2 &&
    drop.y < area.bottom + drop.length
  );
}

// Faster drops are longer, as they would be to the eye.
function giveNewLook(drop: Drop, depth: RainDepth): void {
  const look = looks[depth];
  const pace = Math.random();
  drop.speed = pickAlong(look.speed, pace);
  drop.length = pickAlong(look.length, pace);
  drop.width = pickBetween(look.width);
  drop.opacity = pickBetween(look.opacity);
}

function pickBetween(range: Range): number {
  return pickAlong(range, Math.random());
}

function pickAlong([smallest, largest]: Range, share: number): number {
  return smallest + (largest - smallest) * share;
}
