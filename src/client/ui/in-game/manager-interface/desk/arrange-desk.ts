type Position = { x: number; y: number; angle: number };
type DeskObject = Position & {
  width: number;
  height: number;
  clearance?: number;
  labelWidth?: number;
};

// Everything is measured in the office picture's own pixels. _scene-frame.scss has the same numbers.
export const tabletop = { width: 852, back: 985, depth: 655 };

const places: Record<string, DeskObject> = {
  "job-seekers": { x: 132, y: 1245, angle: -8, width: 195, height: 243 },
  staff: { x: 352, y: 1260, angle: 5, width: 172, height: 258 },
  "phone-history": { x: 553, y: 1245, angle: -7, width: 135, height: 283 },
  "known-fighters": { x: 112, y: 1510, angle: 6, width: 155, height: 207 },
  "other-managers": { x: 302, y: 1520, angle: -7, width: 155, height: 207 },
  evidence: { x: 478, y: 1510, angle: 6, width: 121, height: 160 },
  loan: { x: 466, y: 1045, angle: -10, width: 142, height: 83 },
  clock: { x: 292, y: 1045, angle: -3, width: 218, height: 122 },
  calendar: { x: 692, y: 1060, angle: 6, width: 170, height: 146, clearance: 26 },
  whiskey: { x: 741, y: 1285, angle: 3, width: 112, height: 146, clearance: 32, labelWidth: 160 },
  ashtray: { x: 655, y: 1480, angle: -5, width: 122, height: 133, clearance: 30 },
  rivals: { x: 735, y: 1605, angle: 2, width: 149, height: 47 },
  wallet: { x: 128, y: 1045, angle: -8, width: 105, height: 65 },
  notes: { x: 128, y: 1045, angle: 13, width: 115, height: 65 },
  bundles: { x: 128, y: 1050, angle: 10, width: 137, height: 96 },
  pile: { x: 128, y: 1055, angle: -7, width: 174, height: 124 },
  briefcase: { x: 128, y: 1080, angle: -5, width: 197, height: 200 },
  safe: { x: 128, y: 1080, angle: 3, width: 205, height: 218 },
};

// The desk narrows away from the player, until its sides are inside the scene.
function findSideMargin(top: number): number {
  return Math.max(9, 54 - (top - tabletop.back) * 0.193);
}

export function deskSize(object: DeskObject): { width: number; height: number } {
  const scale = 0.76 + (object.y - tabletop.back) / 3150;
  return { width: object.width * scale, height: object.height * scale };
}

export function hitbox(object: DeskObject): { halfWidth: number; halfHeight: number } {
  const { width, height } = deskSize(object);
  const radians = (Math.abs(object.angle) * Math.PI) / 180;
  const across = Math.max(width, object.labelWidth ?? 0);
  const down = height + (object.clearance ?? 0) * 2;
  return {
    halfWidth: (across * Math.cos(radians) + down * Math.sin(radians)) / 2,
    halfHeight: (down * Math.cos(radians) + across * Math.sin(radians)) / 2,
  };
}

export type Arrangement = Record<string, DeskObject>;

export function arrangeDesk(
  names: string[],
  cash: string,
  previous: Arrangement = {},
  move?: Position & { name: string },
): Arrangement {
  const objects: Arrangement = {};
  for (const name of names) {
    const initial = places[name === "cash" ? cash : name];
    const position = move?.name === name ? move : (previous[name] ?? initial);
    objects[name] = { ...initial, x: position.x, y: position.y, angle: position.angle };
  }
  // A direct drop on an occupied spot exchanges places instead of pushing a whole row away.
  if (move && previous[move.name]) {
    const lifted = previous[move.name];
    for (const [name, neighbour] of Object.entries(objects)) {
      if (name === move.name) continue;
      const { width, height } = deskSize(neighbour);
      if (
        Math.abs(move.x - neighbour.x) < width * 0.36 &&
        Math.abs(move.y - neighbour.y) < height * 0.36
      ) {
        neighbour.x = lifted.x;
        neighbour.y = lifted.y;
        break;
      }
    }
  }
  const pieces = Object.values(objects);
  const origins = pieces.map((piece) => ({ ...piece }));
  // Separate along the shallower overlap. Several passes let a nudge travel through neighbours.
  for (let pass = 0; pass < 100; pass++) {
    let settled = true;
    for (const [index, piece] of pieces.entries()) {
      const box = hitbox(piece);
      const edge = findSideMargin(piece.y - box.halfHeight) + box.halfWidth;
      const x = Math.max(edge, Math.min(tabletop.width - edge, piece.x));
      const y = Math.max(
        tabletop.back + 1 + box.halfHeight,
        Math.min(tabletop.back + tabletop.depth - 2 - box.halfHeight, piece.y),
      );
      if (Math.abs(x - piece.x) + Math.abs(y - piece.y) > 0.05) settled = false;
      piece.x = x;
      piece.y = y;
      for (const neighbour of pieces.slice(index + 1)) {
        const other = hitbox(neighbour);
        const across = box.halfWidth + other.halfWidth + 8 - Math.abs(piece.x - neighbour.x);
        const down = box.halfHeight + other.halfHeight + 8 - Math.abs(piece.y - neighbour.y);
        if (Math.min(across, down) < 0.05) continue;
        const axis = across < down ? "x" : "y";
        const shift = Math.min(across, down) * (piece[axis] < neighbour[axis] ? -0.51 : 0.51);
        piece[axis] += shift;
        neighbour[axis] -= shift;
        settled = false;
      }
    }
    if (settled) return objects;
  }
  if (move) {
    // If an edge blocks a chain of nudges, look for free space beside each neighbour.
    const placed: DeskObject[] = [];
    const order = [
      names.indexOf(move.name),
      ...names
        .map((_, index) => index)
        .filter((index) => names[index] !== move.name)
        .sort((a, b) => pieces[b].width * pieces[b].height - pieces[a].width * pieces[a].height),
    ];
    for (const index of order) {
      const origin = origins[index];
      const piece = pieces[index];
      let bestDistance = Infinity;
      for (const y of [
        origin.y,
        ...Array.from({ length: 56 }, (_, row) => tabletop.back + row * 12),
      ]) {
        const box = hitbox({ ...origin, y });
        if (
          y - box.halfHeight < tabletop.back + 1 ||
          y + box.halfHeight > tabletop.back + tabletop.depth - 2
        )
          continue;
        const left = findSideMargin(y - box.halfHeight) + box.halfWidth;
        const right = tabletop.width - left;
        const choices = [Math.max(left, Math.min(right, origin.x))];
        const blocked = [];
        for (const neighbour of placed) {
          const other = hitbox(neighbour);
          if (Math.abs(y - neighbour.y) >= box.halfHeight + other.halfHeight + 6) continue;
          const gap = box.halfWidth + other.halfWidth + 6;
          blocked.push({ from: neighbour.x - gap, to: neighbour.x + gap });
          choices.push(neighbour.x - gap, neighbour.x + gap);
        }
        for (const x of choices) {
          const distance = (x - origin.x) ** 2 + (y - origin.y) ** 2;
          if (
            x < left ||
            x > right ||
            distance >= bestDistance ||
            blocked.some((range) => x > range.from && x < range.to)
          )
            continue;
          piece.x = x;
          piece.y = y;
          bestDistance = distance;
        }
      }
      if (!Number.isFinite(bestDistance)) return previous;
      placed.push(piece);
    }
    return objects;
  }
  if (Object.keys(previous).length) return arrangeDesk(names, cash);
  return objects;
}
