import type { Facing } from "@/shared-types/game/fight-recording";
import type { FighterPortrait } from "@/shared-types/game/portrait";
import type { FighterFrame } from "./fighter-frames";
import { measureFighterFrame } from "./measure-fighter-frame";
import { findFramePicture, type PaintedPose } from "./painted-poses";

// How far across its picture the face is, from the fighter's back to their front.
const facesAcross: Record<PaintedPose, number> = {
  guard: 0.63,
  punch: 0.53,
  kick: 0.16,
  hit: 0.22,
  "hands-on-knees": 0.9,
  "lying-down": 0.06,
  "walk-1": 0.66,
  "walk-2": 0.66,
  "walk-3": 0.66,
  "walk-4": 0.66,
};

const faceBelowTop = 0.09;

// Where the face is in a painted frame, measured from the feet in shares of the fighter's standing
// height. It is near enough to keep something out of the face's way.
export function findFace(
  portrait: FighterPortrait,
  frame: FighterFrame,
  facing: Facing,
): { across: number; up: number } {
  const { width, height, stepForward } = measureFighterFrame(portrait, frame);
  const forward = stepForward + (facesAcross[findFramePicture(portrait, frame).pose] - 0.5) * width;
  return { across: facing === "left" ? -forward : forward, up: height - faceBelowTop };
}
