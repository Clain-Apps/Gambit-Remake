import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import type { FighterBody, FighterLook } from "@/shared-types/game/fighter-look";
import type { FighterFrame } from "../../../fighter-art/fighter-frames";
import { createPictureSprite, describeMissingArt } from "../../fighter-sprite";
import { readBodySteps } from "../../read-body-steps";

// One bald man in five physiques, with only a handful of poses each.
type Physique = "average" | "big-and-soft" | "big-and-lean" | "thin-and-soft" | "thin-and-lean";

type Pose =
  | "guard"
  | "punch"
  | "kick"
  | "hit"
  | "hands-on-knees"
  | "lying-down"
  | "walk-1"
  | "walk-2"
  | "walk-3"
  | "walk-4";

const sources = import.meta.glob<StaticImageData>("./pictures/*/*.webp", {
  eager: true,
  import: "default",
});

const pictures = new Map(
  Object.entries(sources).map(([file, source]) => {
    const name = file.replace("./pictures/", "").replace(".webp", "");
    const isFace = name.endsWith("face-neutral");
    const image = registerImage({
      source,
      neededFor: /(face-neutral|guard)$/.test(name) ? "game-start" : "in-game",
      width: isFace ? 192 : undefined,
      isReadyMade: !isFace,
    });
    return [name, image];
  }),
);

// Every picture was cut out at one scale, at which a man standing upright is this tall.
const standingPixels = 512;

// How far the middle of a picture is in front of the feet, and how far across it the face is.
const poses: Record<Pose, { stepForward: number; faceAcross: number }> = {
  guard: { stepForward: 0, faceAcross: 0.63 },
  punch: { stepForward: 0.08, faceAcross: 0.53 },
  kick: { stepForward: 0.07, faceAcross: 0.16 },
  hit: { stepForward: 0.01, faceAcross: 0.22 },
  "hands-on-knees": { stepForward: 0.03, faceAcross: 0.9 },
  "lying-down": { stepForward: 0, faceAcross: 0.06 },
  "walk-1": { stepForward: -0.05, faceAcross: 0.66 },
  "walk-2": { stepForward: -0.05, faceAcross: 0.66 },
  "walk-3": { stepForward: -0.05, faceAcross: 0.66 },
  "walk-4": { stepForward: -0.05, faceAcross: 0.66 },
};

const faceBelowTop = 0.09;

type FramePicture = { pose: Pose; missingArt?: string };

const framePictures: Record<FighterFrame, FramePicture> = {
  guard: { pose: "guard" },
  "raise-guard": { pose: "guard" },
  "fighting-stance": { pose: "guard" },
  punch: { pose: "punch" },
  uppercut: { pose: "punch" },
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

function choosePhysique(body: FighterBody): Physique {
  const { strength, fitness } = readBodySteps(body);
  if (strength === 3 || fitness === 3) return "average";
  if (strength > 3) return fitness > 3 ? "big-and-lean" : "big-and-soft";
  return fitness > 3 ? "thin-and-lean" : "thin-and-soft";
}

// Only the average man was painted walking.
function findPose(physique: Physique, frame: FighterFrame): FramePicture {
  if (physique === "average" && /^(walk|run)-/.test(frame)) {
    return { pose: frame.replace("run", "walk") as Pose };
  }
  return framePictures[frame];
}

export function readBaldManSprite({ body }: FighterLook, frame: FighterFrame) {
  const physique = choosePhysique(body);
  const { pose, missingArt } = findPose(physique, frame);
  const image = pictures.get(`${physique}/${pose}`)!;
  const { stepForward, faceAcross } = poses[pose];
  const width = image.attributes.width / standingPixels;
  const height = image.attributes.height / standingPixels;
  const place = { x: stepForward - width / 2, y: -height, width, height };
  return createPictureSprite([{ image, ...place }], {
    box: { left: place.x, top: place.y, width, height },
    face: {
      across: stepForward + (faceAcross - 0.5) * width,
      up: Math.max(0.05, height - faceBelowTop),
    },
    missingArt: describeMissingArt(missingArt),
  });
}

export function findBaldManFace(body: FighterBody): GameImage {
  return pictures.get(`${choosePhysique(body)}/face-neutral`)!;
}
