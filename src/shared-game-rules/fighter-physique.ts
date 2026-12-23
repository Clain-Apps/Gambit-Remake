import type { FighterPortrait } from "@/shared-types/game/portrait";

// The closest painted body for every physique. Each row is a size, from the smallest to the largest,
// and goes from the least toned to the most. Only five bodies are painted, so neighbours share one.
const bodiesBySizeAndTone: FighterPortrait[][] = [
  ["fighter-teal", "fighter-teal", "fighter-teal", "fighter-topknot", "fighter-topknot"],
  ["fighter-teal", "fighter-teal", "fighter-teal", "fighter-topknot", "fighter-topknot"],
  ["fighter-curls", "fighter-curls", "fighter-curls", "fighter-topknot", "fighter-topknot"],
  ["fighter-copper", "fighter-copper", "fighter-violet", "fighter-violet", "fighter-violet"],
  ["fighter-copper", "fighter-copper", "fighter-violet", "fighter-violet", "fighter-violet"],
];

// Strength decides how large a fighter looks, and fitness how toned.
export function choosePortraitForStats({
  strength,
  fitness,
}: {
  strength: number;
  fitness: number;
}): FighterPortrait {
  return bodiesBySizeAndTone[readPhysiqueStep(strength)][readPhysiqueStep(fitness)];
}

// Five steps, from 0 to 4. A stat of 5 is the middle one, and 9 or more is the highest.
export function readPhysiqueStep(stat: number): number {
  return [2, 4, 7, 9].filter((start) => stat >= start).length;
}
