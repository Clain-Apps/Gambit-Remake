import type { Facing } from "@/shared-types/game/fight-recording";
import { isAnyBodyPortrait } from "@/shared-game-rules/fighter-physique";
import type { FighterFrame } from "./fighter-frames";
import type { FighterLook } from "./fighter-look";
import { findJointedLayout } from "./jointed-fighter/find-jointed-layout";
import { measureFighterFrame } from "./measure-fighter-frame";

// How far across its picture the face is, from the fighter's back to their front.
const facesAcross: Partial<Record<FighterFrame, number>> = {
  "stand-tall": 0.5,
  "raise-guard": 0.5,
  "fighting-stance": 0.53,
  "walk-2": 0.66,
  "walk-3": 0.7,
  "run-1": 0.7,
  "run-2": 0.7,
  "run-3": 0.68,
  "run-4": 0.72,
  "punch-wind-up": 0.65,
  punch: 0.4,
  "kick-wind-up": 0.48,
  kick: 0.3,
  "lean-back": 0.2,
  duck: 0.8,
  hit: 0.3,
  "hands-on-knees": 0.68,
  exhausted: 0.83,
  "hold-mouth": 0.68,
  nauseous: 0.83,
  "hold-head": 0.5,
  disoriented: 0.5,
  "hold-ribs": 0.69,
  "hurt-ribs": 0.83,
  rampage: 0.7,
  "fall-to-knees": 0.16,
  "cheer-one-arm": 0.46,
  "cheer-both-arms": 0.5,
};

const usualFaceAcross = 0.57;
const faceBelowTop = 0.12;

// Where the face is in a painted frame, measured from the feet in shares of the fighter's standing
// height. It is near enough to keep something out of the face's way.
export function findFace(
  { portrait, physique }: FighterLook,
  frame: FighterFrame,
  facing: Facing,
): { across: number; up: number } {
  if (isAnyBodyPortrait(portrait)) {
    const { across, up } = findJointedLayout(physique, frame).face;
    return { across: facing === "left" ? -across : across, up };
  }
  const { width, height, stepForward } = measureFighterFrame(portrait, frame);
  const forward = stepForward + ((facesAcross[frame] ?? usualFaceAcross) - 0.5) * width;
  return { across: facing === "left" ? -forward : forward, up: height - faceBelowTop };
}
