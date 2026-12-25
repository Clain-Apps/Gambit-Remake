import type { FighterPortrait } from "@/shared-types/game/portrait";
import type { FighterFrame } from "./fighter-frames";

// The pictures that exist for every physique. Lying down is the hit, turned on its back.
const sharedPoses = ["guard", "punch", "kick", "hit", "hands-on-knees", "lying-down"] as const;

const walkingPoses = ["walk-1", "walk-2", "walk-3", "walk-4"] as const;

export type PaintedPose = (typeof sharedPoses)[number] | (typeof walkingPoses)[number];

// Poses that only some physiques have been painted in so far. Each is named after the frame it shows.
const extraPoses: Partial<Record<FighterPortrait, readonly (PaintedPose & FighterFrame)[]>> = {
  "fighter-average": walkingPoses,
};

type FramePicture = {
  pose: PaintedPose;
  // What the picture should have shown. Only there while another picture stands in for it.
  missingArt?: string;
};

// Which of the shared pictures shows each frame. When a missing one has been painted for everybody, add
// it to the shared poses and point its frame at it here, and its symbol disappears everywhere.
const sharedFramePictures: Record<FighterFrame, FramePicture> = {
  guard: { pose: "guard" },
  "raise-guard": { pose: "guard" },
  "fighting-stance": { pose: "guard" },
  "punch-wind-up": { pose: "guard" },
  "kick-wind-up": { pose: "guard" },
  punch: { pose: "punch" },
  kick: { pose: "kick" },
  hit: { pose: "hit" },
  "hands-on-knees": { pose: "hands-on-knees" },
  exhausted: { pose: "hands-on-knees" },
  "stand-tall": { pose: "guard", missingArt: "standing tall" },
  "walk-1": { pose: "guard", missingArt: "walking" },
  "walk-2": { pose: "guard", missingArt: "walking" },
  "walk-3": { pose: "guard", missingArt: "walking" },
  "walk-4": { pose: "guard", missingArt: "walking" },
  "run-1": { pose: "guard", missingArt: "running" },
  "run-2": { pose: "guard", missingArt: "running" },
  "run-3": { pose: "guard", missingArt: "running" },
  "run-4": { pose: "guard", missingArt: "running" },
  "cover-face": { pose: "guard", missingArt: "defending" },
  block: { pose: "guard", missingArt: "blocking" },
  "lean-back": { pose: "guard", missingArt: "dodging" },
  duck: { pose: "guard", missingArt: "dodging" },
  "hold-mouth": { pose: "hands-on-knees", missingArt: "being sick" },
  nauseous: { pose: "hands-on-knees", missingArt: "being sick" },
  "hold-head": { pose: "guard", missingArt: "seeing things" },
  disoriented: { pose: "guard", missingArt: "seeing things" },
  "hold-ribs": { pose: "hands-on-knees", missingArt: "hurt" },
  "hurt-ribs": { pose: "hands-on-knees", missingArt: "hurt" },
  rampage: { pose: "guard", missingArt: "rampage" },
  "fall-to-knees": { pose: "hands-on-knees", missingArt: "falling" },
  "fall-back": { pose: "lying-down", missingArt: "falling" },
  "lying-down": { pose: "lying-down", missingArt: "knocked out" },
  "cheer-one-arm": { pose: "guard", missingArt: "cheering" },
  "cheer-both-arms": { pose: "guard", missingArt: "cheering" },
};

export function listPaintedPoses(portrait: FighterPortrait): PaintedPose[] {
  return [...sharedPoses, ...(extraPoses[portrait] ?? [])];
}

export function findFramePicture(portrait: FighterPortrait, frame: FighterFrame): FramePicture {
  const extraPose = extraPoses[portrait]?.find((pose) => pose === frame);
  if (extraPose !== undefined) return { pose: extraPose };
  // Quick walking looks more like running than standing still does.
  const walkingPose = walkingPoses.find((pose) => pose.replace("walk", "run") === frame);
  if (walkingPose !== undefined && extraPoses[portrait]?.includes(walkingPose)) {
    return { ...sharedFramePictures[frame], pose: walkingPose };
  }
  return sharedFramePictures[frame];
}

// What to say about a picture that only stands in for the right one, or null when it is right.
export function describeMissingArt(portrait: FighterPortrait, frame: FighterFrame): string | null {
  const { missingArt } = findFramePicture(portrait, frame);
  return missingArt === undefined ? null : `No art yet: ${missingArt}`;
}
