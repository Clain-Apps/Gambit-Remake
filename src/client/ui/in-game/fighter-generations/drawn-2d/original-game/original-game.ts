import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import type { FighterPose } from "@/shared-types/game/fight-recording";
import type { FighterBody, FighterLook } from "@/shared-types/game/fighter-look";
import type { FighterFrame } from "../../../fighter-art/fighter-frames";
import { createPictureSprite, type FighterSprite } from "../../fighter-sprite";
import { readBodySteps } from "../../read-body-steps";

// The fighters of the original Gambit: its default, fast and muscle skins.
type Skin = "default" | "fast" | "muscle";

type Pose =
  | "idle"
  | "walking"
  | "punching"
  | "kicking"
  | "blocking"
  | "defending"
  | "dodging"
  | "taking-hit"
  | "recovering"
  | "knocked-out"
  | "victory";

const sources = import.meta.glob<StaticImageData>("./pictures/*/*.webp", {
  eager: true,
  import: "default",
});

const pictures = new Map(
  Object.entries(sources).map(([file, source]) => [
    file.replace("./pictures/", "").replace(".webp", ""),
    registerImage({ source, neededFor: "game-start", isReadyMade: true }),
  ]),
);

// How tall each stands in its own pixels, and the square around its head for a portrait.
const skins: Record<Skin, { standingPixels: number; head: [x: number, y: number, size: number] }> =
  {
    default: { standingPixels: 89, head: [9, 0, 26] },
    fast: { standingPixels: 82, head: [17, 0, 26] },
    muscle: { standingPixels: 94, head: [21, 0, 30] },
  };

const framePoses: Record<FighterFrame, Pose> = {
  "stand-tall": "idle",
  guard: "idle",
  "raise-guard": "idle",
  "fighting-stance": "idle",
  "walk-1": "walking",
  "walk-2": "idle",
  "walk-3": "walking",
  "walk-4": "idle",
  "run-1": "walking",
  "run-2": "idle",
  "run-3": "walking",
  "run-4": "idle",
  punch: "punching",
  uppercut: "punching",
  kick: "kicking",
  "cover-face": "defending",
  block: "blocking",
  "lean-back": "dodging",
  duck: "dodging",
  hit: "taking-hit",
  "hands-on-knees": "recovering",
  exhausted: "recovering",
  "hold-mouth": "recovering",
  nauseous: "recovering",
  "hold-head": "taking-hit",
  disoriented: "dodging",
  "hold-ribs": "recovering",
  "hurt-ribs": "recovering",
  rampage: "victory",
  "fall-to-knees": "recovering",
  "fall-back": "taking-hit",
  "lying-down": "knocked-out",
  "cheer-one-arm": "victory",
  "cheer-both-arms": "victory",
};

function chooseSkin(body: FighterBody): Skin {
  const { strength, fitness } = readBodySteps(body);
  if (strength > 3) return "muscle";
  return fitness > 3 ? "fast" : "default";
}

// The default skin has no picture of standing still: the original showed it walking.
function findPicture(skin: Skin, pose: Pose): GameImage {
  return pictures.get(`${skin}/${pose}`) ?? pictures.get(`${skin}/walking`)!;
}

export function readOriginalSprite({ body }: FighterLook, frame: FighterFrame): FighterSprite {
  const skin = chooseSkin(body);
  const pose = framePoses[frame];
  const image = findPicture(skin, pose);
  const width = image.attributes.width / skins[skin].standingPixels;
  const height = image.attributes.height / skins[skin].standingPixels;
  const place = { x: -width / 2, y: -height, width, height };
  return createPictureSprite([{ image, ...place }], {
    box: { left: place.x, top: place.y, width, height },
    face:
      pose === "knocked-out"
        ? { across: -width * 0.35, up: height / 2 }
        : { across: 0.08, up: Math.min(0.85, height) },
    missingArt: null,
    isPixelArt: true,
  });
}

export function findOriginalPortrait(body: FighterBody) {
  const skin = chooseSkin(body);
  return { image: findPicture(skin, "idle"), head: skins[skin].head };
}

// The original game drew fewer things than a fight can now ask for.
const originalPoses: Partial<Record<FighterPose, Pose>> = {
  standing: "idle",
  walking: "walking",
  punching: "punching",
  kicking: "kicking",
  defending: "defending",
  blocking: "blocking",
  dodging: "dodging",
  "taking-hit": "taking-hit",
  recovering: "recovering",
  "knocked-out": "knocked-out",
  victorious: "victory",
};

export function hasOriginalPicture(body: FighterBody, pose: FighterPose): boolean {
  const originalPose = originalPoses[pose];
  return originalPose !== undefined && pictures.has(`${chooseSkin(body)}/${originalPose}`);
}
