import type { FighterBody, PhysiqueStep } from "@/shared-types/game/fighter-look";

// Strength decides how muscular a fighter looks, and fitness how toned.
export function chooseBodyForStats({
  strength,
  fitness,
}: {
  strength: number;
  fitness: number;
}): FighterBody {
  return `strength-${readPhysiqueStep(strength)}-fitness-${readPhysiqueStep(fitness)}`;
}

// Five steps. A stat of 5 is the middle one, and 9 or more is the highest.
export function readPhysiqueStep(stat: number): PhysiqueStep {
  const stepsUp = [2, 4, 7, 9].filter((start) => stat >= start).length;
  return (stepsUp + 1) as PhysiqueStep;
}
