import type { FighterBody, PhysiqueStep } from "@/shared-types/game/fighter-look";

// The strength and fitness steps, from 1 to 5, that a body is named after.
export function readBodySteps(body: FighterBody): {
  strength: PhysiqueStep;
  fitness: PhysiqueStep;
} {
  const [, strength, , fitness] = body.split("-");
  return {
    strength: Number(strength) as PhysiqueStep,
    fitness: Number(fitness) as PhysiqueStep,
  };
}
