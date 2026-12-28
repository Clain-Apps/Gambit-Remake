import type { FighterFrame } from "../../../fighter-art/fighter-frames";
import { createPictureSprite, type FighterSprite } from "../../fighter-sprite";
import type { GameImage } from "@/client/asset-preloading/game-image";
import type { FrameSize } from "./measure-painted-frame";

// The frames the first painted fighters have. They have no uppercut, and their punch and kick have a
// wind-up that the fight no longer shows.
export type PaintedFrame = Exclude<FighterFrame, "uppercut"> | "punch-wind-up" | "kick-wind-up";

export function readPaintedFrame(frame: FighterFrame): PaintedFrame {
  return frame === "uppercut" ? "punch" : frame;
}

// How far across its picture the face is, from the fighter's back to their front.
const facesAcross: Partial<Record<PaintedFrame, number>> = {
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
  "lying-down": 0.08,
  "cheer-one-arm": 0.46,
  "cheer-both-arms": 0.5,
};

const usualFaceAcross = 0.57;
const faceBelowTop = 0.12;

// One painted picture of a whole man, standing where his feet are.
export function createPaintedFrameSprite(
  image: GameImage,
  frame: PaintedFrame,
  { width, height, stepForward }: FrameSize,
): FighterSprite {
  const place = { x: stepForward - width / 2, y: -height, width, height };
  return createPictureSprite([{ image, ...place }], {
    box: { left: place.x, top: place.y, width, height },
    face: {
      across: stepForward + ((facesAcross[frame] ?? usualFaceAcross) - 0.5) * width,
      up: Math.max(0.05, height - faceBelowTop),
    },
    missingArt: null,
  });
}
