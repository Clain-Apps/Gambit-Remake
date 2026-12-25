import type { FighterPortrait } from "@/shared-types/game/portrait";
import type { FighterFrame } from "./fighter-frames";
import { fighterBodies } from "./fighter-pictures";
import { findFramePicture, type PaintedPose } from "./painted-poses";

// In shares of the fighter's standing height.
type FrameSize = { width: number; height: number; stepForward: number };

// Every picture of every physique was cut out at one scale, at which a man standing upright is this
// tall. So nobody grows or shrinks when they change pose or physique.
const standingPixels = 512;

// How far the middle of a picture is in front of the fighter's feet. An arm or a leg that sticks out
// would otherwise push the feet away from where they stand. A kick stays further back than that, or
// it would go straight through somebody within reach.
const stepsForward: Record<PaintedPose, number> = {
  guard: 0,
  punch: 0.08,
  kick: 0.07,
  hit: 0.01,
  "hands-on-knees": 0.03,
  "lying-down": 0,
  "walk-1": -0.05,
  "walk-2": -0.05,
  "walk-3": -0.05,
  "walk-4": -0.05,
};

// How big to draw a frame and where.
export function measureFighterFrame(portrait: FighterPortrait, frame: FighterFrame): FrameSize {
  const { width, height } = fighterBodies[portrait][frame].attributes;
  return {
    width: width / standingPixels,
    height: height / standingPixels,
    stepForward: stepsForward[findFramePicture(portrait, frame).pose],
  };
}
