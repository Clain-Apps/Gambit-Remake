// The octagon the fight happens in. x grows to the right and y grows upwards.
export type Point = { x: number; y: number };

// The corners, clockwise from the left. These are the original game's.
export const arenaCorners: readonly Point[] = [
  { x: 16, y: 261 },
  { x: 248, y: 355 },
  { x: 535, y: 355 },
  { x: 760, y: 265 },
  { x: 793, y: 113 },
  { x: 567, y: 0 },
  { x: 223, y: 0 },
  { x: 0, y: 113 },
];

export const arenaCentre: Point = { x: 392, y: 177.5 };

// Feet stay this far inside the edge, so that bodies do too.
const edgeMargin = 14;

export type Edge = { corner: Point; inwards: Point };

const arenaEdges = findEdges(arenaCorners);

// The sides of a floor, whose corners go clockwise.
export function findEdges(corners: readonly Point[]): Edge[] {
  return corners.map((corner, index) => {
    const nextCorner = corners[(index + 1) % corners.length];
    const length = measureDistance(corner, nextCorner);
    return {
      corner,
      inwards: { x: (nextCorner.y - corner.y) / length, y: (corner.x - nextCorner.x) / length },
    };
  });
}

export function measureDistance(from: Point, to: Point): number {
  // Fights ask this so often that Math.hypot, which is much slower, would double their cost.
  return Math.sqrt((to.x - from.x) ** 2 + (to.y - from.y) ** 2);
}

export function movePoint({ x, y }: Point, heading: number, distance: number): Point {
  return { x: x + Math.cos(heading) * distance, y: y + Math.sin(heading) * distance };
}

// How much room there is before the nearest edge stops a fighter. Below zero is out of bounds.
export function measureRoomToEdge(point: Point): number {
  let room = Infinity;
  for (const edge of arenaEdges) room = Math.min(room, measureRoomInsideEdge(point, edge));
  return room;
}

// Moves a point that is out of bounds to the edge it crossed, so that a fighter slides along it.
export function keepInsideArena(point: Point): Point {
  let inside = point;
  // Twice, because being pushed off one edge can cross the next one near a corner.
  for (let pass = 0; pass < 2; pass += 1) {
    for (const edge of arenaEdges) {
      const room = measureRoomInsideEdge(inside, edge);
      if (room >= 0) continue;
      inside = { x: inside.x - edge.inwards.x * room, y: inside.y - edge.inwards.y * room };
    }
  }
  return inside;
}

function measureRoomInsideEdge(point: Point, { corner, inwards }: Edge): number {
  const distance = (point.x - corner.x) * inwards.x + (point.y - corner.y) * inwards.y;
  return distance - edgeMargin;
}
