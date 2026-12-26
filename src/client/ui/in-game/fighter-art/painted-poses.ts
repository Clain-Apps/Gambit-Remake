import type { FighterBody } from "@/shared-types/game/fighter-look";
import type { Box } from "./fighter-pictures";
import type { FighterFrame } from "./fighter-frames";

// The pictures a fighter can be shown with. Standing is put together from pieces, so it can show every
// look. Each of the others is one finished picture of the average body, in fitted shorts.
export type PaintedPose =
  | "standing"
  | "step-back"
  | "block"
  | "punch"
  | "uppercut"
  | "kick"
  | "hit"
  | "hands-on-knees"
  | "stagger"
  | "victory"
  | "lying-down";

type FramePicture = {
  pose: PaintedPose;
  // What the picture should have shown. Only there while another pose stands in for it.
  missingArt?: string;
};

// When a missing pose has been painted, add it to the poses and point its frame at it here, and its
// symbol disappears everywhere.
export const framePictures: Record<FighterFrame, FramePicture> = {
  guard: { pose: "standing" },
  "stand-tall": { pose: "standing" },
  "raise-guard": { pose: "step-back" },
  "fighting-stance": { pose: "step-back" },
  punch: { pose: "punch" },
  uppercut: { pose: "uppercut" },
  kick: { pose: "kick" },
  "cover-face": { pose: "block" },
  block: { pose: "block" },
  hit: { pose: "hit" },
  "hands-on-knees": { pose: "hands-on-knees" },
  exhausted: { pose: "hands-on-knees" },
  "hold-head": { pose: "stagger" },
  disoriented: { pose: "stagger" },
  "cheer-one-arm": { pose: "victory" },
  "cheer-both-arms": { pose: "victory" },
  "walk-1": { pose: "standing", missingArt: "walking" },
  "walk-2": { pose: "standing", missingArt: "walking" },
  "walk-3": { pose: "standing", missingArt: "walking" },
  "walk-4": { pose: "standing", missingArt: "walking" },
  "run-1": { pose: "standing", missingArt: "running" },
  "run-2": { pose: "standing", missingArt: "running" },
  "run-3": { pose: "standing", missingArt: "running" },
  "run-4": { pose: "standing", missingArt: "running" },
  "lean-back": { pose: "block", missingArt: "dodging" },
  duck: { pose: "block", missingArt: "dodging" },
  "hold-mouth": { pose: "hands-on-knees", missingArt: "being sick" },
  nauseous: { pose: "hands-on-knees", missingArt: "being sick" },
  "hold-ribs": { pose: "hands-on-knees", missingArt: "hurt" },
  "hurt-ribs": { pose: "hands-on-knees", missingArt: "hurt" },
  rampage: { pose: "step-back", missingArt: "rampage" },
  "fall-to-knees": { pose: "stagger", missingArt: "falling" },
  "fall-back": { pose: "lying-down", missingArt: "falling" },
  "lying-down": { pose: "lying-down", missingArt: "knocked out" },
};

// Everything is measured on the canvas the pictures were painted on, where a man standing upright is
// this tall. So nobody grows or shrinks when they change pose or physique.
export const standingPixels = 1102;
export const groundY = 1181;

type PoseMeasurements = {
  // The body, without a haircut that sticks out of it.
  box: Box;
  // The point above where the fighter stands. Arms and legs that stick out do not move it.
  feetX: number;
  // Near enough to keep something out of the face's way.
  face: { x: number; y: number };
};

export const poseMeasurements: Record<PaintedPose, PoseMeasurements> = {
  standing: {
    box: { x: 301, y: 79, width: 414, height: 1102 },
    feetX: 523,
    face: { x: 555, y: 165 },
  },
  "step-back": {
    box: { x: 241, y: 124, width: 577, height: 1057 },
    feetX: 529,
    face: { x: 619, y: 210 },
  },
  block: {
    box: { x: 343, y: 80, width: 372, height: 1101 },
    feetX: 523,
    face: { x: 545, y: 165 },
  },
  punch: {
    box: { x: 146, y: 148, width: 760, height: 1033 },
    feetX: 424,
    face: { x: 510, y: 235 },
  },
  uppercut: {
    box: { x: 147, y: 153, width: 664, height: 1028 },
    feetX: 440,
    face: { x: 540, y: 240 },
  },
  kick: {
    box: { x: 174, y: 167, width: 752, height: 1014 },
    feetX: 413,
    face: { x: 330, y: 250 },
  },
  hit: {
    box: { x: 207, y: 116, width: 609, height: 1065 },
    feetX: 500,
    face: { x: 430, y: 190 },
  },
  "hands-on-knees": {
    box: { x: 306, y: 133, width: 460, height: 1048 },
    feetX: 502,
    face: { x: 710, y: 220 },
  },
  stagger: {
    box: { x: 207, y: 108, width: 608, height: 1073 },
    feetX: 500,
    face: { x: 450, y: 190 },
  },
  victory: {
    box: { x: 321, y: 80, width: 462, height: 1101 },
    feetX: 523,
    face: { x: 555, y: 165 },
  },
  "lying-down": {
    box: { x: -64, y: 569, width: 1152, height: 612 },
    feetX: 512,
    face: { x: 60, y: 980 },
  },
};

export function measureFrame(frame: FighterFrame): PoseMeasurements {
  return poseMeasurements[framePictures[frame].pose];
}

// These need wider shorts and wraps than the rest, and have a punch of their own.
const broadBodies: FighterBody[] = [
  "strength-4-fitness-1",
  "strength-4-fitness-2",
  "strength-4-fitness-3",
  "strength-5-fitness-1",
  "strength-5-fitness-2",
  "strength-5-fitness-3",
  "strength-5-fitness-4",
];

export function isBroad(body: FighterBody): boolean {
  return broadBodies.includes(body);
}
