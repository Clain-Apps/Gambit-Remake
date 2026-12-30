import type { FighterBody, PhysiqueStep } from "@/shared-types/game/fighter-look";
import { readBodySteps } from "../read-body-steps";

// The 3D models are shaped in three steps of each stat, so two of the game's five share a shape.
const modelSteps = { 1: 1, 2: 1, 3: 3, 4: 3, 5: 5 } as const satisfies Record<PhysiqueStep, number>;

export function readModelPhysique(body: FighterBody): { strength: 1 | 3 | 5; fitness: 1 | 3 | 5 } {
  const { strength, fitness } = readBodySteps(body);
  return { strength: modelSteps[strength], fitness: modelSteps[fitness] };
}
