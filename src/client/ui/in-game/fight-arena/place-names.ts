import type { FighterAtTime } from "./read-fight-at";

type PlacedName = { fighterAtTime: FighterAtTime; x: number; y: number };

// Shares of the size of the letters.
const letterWidth = 0.56;
const spaceBetweenNames = 0.6;
const lineHeight = 1.2;

// Where each name goes: at the fighter's feet, moved aside where two names would cover each other.
// Measured like the arena, with y growing upwards.
export function placeNames(fighters: FighterAtTime[], size: number): PlacedName[] {
  const names = fighters
    .map((fighterAtTime) => ({ fighterAtTime, x: fighterAtTime.x, y: fighterAtTime.y }))
    .toSorted((one, other) => one.x - other.x);

  names.forEach((left, index) => {
    for (const right of names.slice(index + 1)) {
      const letters =
        left.fighterAtTime.fighter.name.length + right.fighterAtTime.fighter.name.length;
      const roomNeeded = ((letters * letterWidth) / 2 + spaceBetweenNames) * size;
      const overlap = roomNeeded - (right.x - left.x);
      // Names on nearly separate lines move only a little, so that nothing jumps.
      const linesApart = Math.abs(left.y - right.y) / (lineHeight * size);
      const share = Math.min(1, Math.max(0, 2 * (1 - linesApart)));
      if (overlap <= 0 || share === 0) continue;
      left.x -= (overlap * share) / 2;
      right.x += (overlap * share) / 2;
    }
  });
  return names;
}
