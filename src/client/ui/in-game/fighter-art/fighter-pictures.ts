import type { StaticImageData } from "next/image";
import type { AssetStage } from "@/client/asset-preloading/asset-preloader";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import { oneBodyPortraits, type OneBodyPortrait } from "@/shared-types/game/portrait";
import { fighterFrames, type FighterFrame } from "./fighter-frames";

// The men painted with one body. Each folder holds his body in every frame, and his face in five
// tempers. Whoever is only a head is in jointed-fighter/jointed-fighter-pictures.ts.
const sources = import.meta.glob<StaticImageData>(
  ["./fighter-*/*.webp", "!./fighter-*/head-*.webp"],
  {
    eager: true,
    import: "default",
  },
);

export const fighterTempers = ["scared", "worried", "neutral", "confident", "amped"] as const;
export type FighterTemper = (typeof fighterTempers)[number];

export const fighterBodies = registerForEverybody(fighterFrames, (portrait, frame) =>
  registerImage({
    source: sources[`./${portrait}/${frame}.webp`],
    // The office shows this one on the fighter's card.
    neededFor: frame === "stand-tall" ? "game-start" : "in-game",
    // Already the size it is shown at on a sharp phone screen.
    isReadyMade: true,
  }),
);

export const fighterFaces = registerForEverybody(fighterTempers, (portrait, temper) =>
  registerFace(sources[`./${portrait}/face-${temper}.webp`], readFaceStage(temper)),
);

// The neutral face is the fighter's portrait everywhere in the office.
function readFaceStage(temper: FighterTemper): AssetStage {
  return temper === "neutral" ? "game-start" : "in-game";
}

function registerFace(source: StaticImageData, neededFor: AssetStage): GameImage {
  return registerImage({ source, neededFor, width: 192 });
}

function registerForEverybody<Name extends string>(
  names: readonly Name[],
  register: (portrait: OneBodyPortrait, name: Name) => GameImage,
): Record<OneBodyPortrait, Record<Name, GameImage>> {
  return Object.fromEntries(
    oneBodyPortraits.map((portrait) => [
      portrait,
      Object.fromEntries(names.map((name) => [name, register(portrait, name)])),
    ]),
  ) as Record<OneBodyPortrait, Record<Name, GameImage>>;
}

export function readFrameSize(
  portrait: OneBodyPortrait,
  frame: FighterFrame,
): { width: number; height: number } {
  return fighterBodies[portrait][frame].attributes;
}
