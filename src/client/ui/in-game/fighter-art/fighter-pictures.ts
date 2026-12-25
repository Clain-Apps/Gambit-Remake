import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import { fighterPortraits, type FighterPortrait } from "@/shared-types/game/portrait";
import { fighterFrames, type FighterFrame } from "./fighter-frames";
import { findFramePicture, listPaintedPoses, type PaintedPose } from "./painted-poses";

// Each folder holds the same man with another physique: his body in every painted pose, and his face.
const sources = import.meta.glob<StaticImageData>("./fighter-*/*.webp", {
  eager: true,
  import: "default",
});

// Frames that share a picture share the same image.
export const fighterBodies: Record<FighterPortrait, Record<FighterFrame, GameImage>> = createRecord(
  fighterPortraits,
  (portrait) => {
    const paintedBodies = createRecord(listPaintedPoses(portrait), (pose) =>
      registerBody(portrait, pose),
    );
    return createRecord(
      fighterFrames,
      (frame) => paintedBodies[findFramePicture(portrait, frame).pose],
    );
  },
);

// Their portrait everywhere in the office, too.
export const fighterFaces: Record<FighterPortrait, GameImage> = createRecord(
  fighterPortraits,
  (portrait) =>
    registerImage({
      source: sources[`./${portrait}/face-neutral.webp`],
      neededFor: "game-start",
      width: 192,
    }),
);

function registerBody(portrait: FighterPortrait, pose: PaintedPose): GameImage {
  return registerImage({
    source: sources[`./${portrait}/${pose}.webp`],
    // The office shows this one on the fighter's card.
    neededFor: pose === "guard" ? "game-start" : "in-game",
    // Already the size it is shown at on a sharp phone screen.
    isReadyMade: true,
  });
}

function createRecord<Name extends string, Value>(
  names: readonly Name[],
  createValue: (name: Name) => Value,
): Record<Name, Value> {
  return Object.fromEntries(names.map((name) => [name, createValue(name)])) as Record<Name, Value>;
}
