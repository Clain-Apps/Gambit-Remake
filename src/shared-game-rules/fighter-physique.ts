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

// Five steps: 0 to 1, 2 to 3, 4 to 5, 6 to 7, and 8 or more. The 3D fighter shows them in pairs, so that
// a stat up to 3 is its least, 4 to 7 its middle and 8 or more its most.
export function readPhysiqueStep(stat: number): PhysiqueStep {
  const stepsUp = [2, 4, 6, 8].filter((start) => stat >= start).length;
  return (stepsUp + 1) as PhysiqueStep;
}
