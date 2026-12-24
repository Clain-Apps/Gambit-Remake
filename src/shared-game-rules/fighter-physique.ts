import type { Physique } from "@/shared-types/game/fighter";
import {
  anyBodyPortraits,
  type AnyBodyPortrait,
  type OneBodyPortrait,
  type PortraitName,
} from "@/shared-types/game/portrait";

type BodyStats = { strength: number; fitness: number };

// How somebody with these stats looks. Whoever is only a head keeps it, and gets another body. Anybody
// else becomes the painted man who comes closest.
export function chooseFighterLook(
  portrait: PortraitName | null,
  stats: BodyStats,
): { portrait: PortraitName; physique: Physique } {
  return {
    portrait: isAnyBodyPortrait(portrait) ? portrait : choosePortraitForStats(stats),
    physique: readPhysique(stats),
  };
}

export function isAnyBodyPortrait(
  portrait: string | null | undefined,
): portrait is AnyBodyPortrait {
  return anyBodyPortraits.some((anyBodyPortrait) => anyBodyPortrait === portrait);
}

// Strength decides the size and fitness the tone: 0 to 2 is the first step, 3 and 4 the second, 5 and 6
// the third, 7 and 8 the fourth, and anything above that the last.
export function readPhysique({ strength, fitness }: BodyStats): Physique {
  function readStep(stat: number): number {
    return [3, 5, 7, 9].filter((start) => stat >= start).length;
  }
  return { size: readStep(strength), tone: readStep(fitness) };
}

// The closest of the six men painted with one body, for every physique. Each row is a size, from the
// smallest to the largest, and goes from the least toned to the most. Neighbours share a body.
// Fighters start with 1 to 4 in both stats, which is the first three rows and columns, so those hold as
// many different bodies as fit.
const bodiesBySizeAndTone: OneBodyPortrait[][] = [
  ["fighter-teal", "fighter-teal", "fighter-topknot", "fighter-topknot", "fighter-topknot"],
  ["fighter-teal", "fighter-ash", "fighter-topknot", "fighter-topknot", "fighter-topknot"],
  ["fighter-copper", "fighter-copper", "fighter-curls", "fighter-topknot", "fighter-topknot"],
  ["fighter-copper", "fighter-copper", "fighter-violet", "fighter-violet", "fighter-violet"],
  ["fighter-copper", "fighter-copper", "fighter-violet", "fighter-violet", "fighter-violet"],
];

// Strength decides how large a fighter looks, and fitness how toned.
export function choosePortraitForStats({ strength, fitness }: BodyStats): OneBodyPortrait {
  return bodiesBySizeAndTone[readPhysiqueStep(strength)][readPhysiqueStep(fitness)];
}

// Five steps, from 0 to 4. A stat of 5 is the middle one, and 9 or more is the highest.
export function readPhysiqueStep(stat: number): number {
  return [2, 4, 7, 9].filter((start) => stat >= start).length;
}
