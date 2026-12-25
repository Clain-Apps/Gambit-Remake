import type { FighterPortrait } from "@/shared-types/game/portrait";

// The closest painted physique for every body. Each row is a size, from the smallest to the largest,
// and goes from the least toned to the most. Only the four corners and the middle are painted, so
// neighbours share one. Fighters start with 1 to 4 in both stats, which is the first three rows and
// columns, so those hold as many different physiques as fit.
const physiquesBySizeAndTone: FighterPortrait[][] = [
  [
    "fighter-thin-and-soft",
    "fighter-thin-and-soft",
    "fighter-thin-and-lean",
    "fighter-thin-and-lean",
    "fighter-thin-and-lean",
  ],
  [
    "fighter-thin-and-soft",
    "fighter-average",
    "fighter-thin-and-lean",
    "fighter-thin-and-lean",
    "fighter-thin-and-lean",
  ],
  [
    "fighter-big-and-soft",
    "fighter-big-and-soft",
    "fighter-average",
    "fighter-average",
    "fighter-thin-and-lean",
  ],
  [
    "fighter-big-and-soft",
    "fighter-big-and-soft",
    "fighter-big-and-lean",
    "fighter-big-and-lean",
    "fighter-big-and-lean",
  ],
  [
    "fighter-big-and-soft",
    "fighter-big-and-soft",
    "fighter-big-and-lean",
    "fighter-big-and-lean",
    "fighter-big-and-lean",
  ],
];

// Strength decides how large a fighter looks, and fitness how toned.
export function choosePortraitForStats({
  strength,
  fitness,
}: {
  strength: number;
  fitness: number;
}): FighterPortrait {
  return physiquesBySizeAndTone[readPhysiqueStep(strength)][readPhysiqueStep(fitness)];
}

// Five steps, from 0 to 4. A stat of 5 is the middle one, and 9 or more is the highest.
export function readPhysiqueStep(stat: number): number {
  return [2, 4, 7, 9].filter((start) => stat >= start).length;
}
