import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import picturePlaces from "./picture-places.json";

// In pixels of the canvas that every fighter picture was painted on, with y growing downwards.
export type Box = { x: number; y: number; width: number; height: number };

export type FighterPicture = { name: string; image: GameImage; place: Box };

const sources = import.meta.glob<StaticImageData>("./*/*.webp", { eager: true, import: "default" });

// Every fighter's portrait is made of these, and the office shows it right away.
const officePictures = /^(bodies\/|hair\/|heads\/.*-neutral$)/;

// Named after their folder and file. scripts/prepare-fighter-art.mjs makes them and picture-places.json.
export const fighterPictures: ReadonlyMap<string, FighterPicture> = new Map(
  Object.entries(picturePlaces).map(([name, place]) => [
    name,
    {
      name,
      place,
      image: registerImage({
        source: sources[`./${name}.webp`],
        neededFor: officePictures.test(name) ? "game-start" : "in-game",
        // Already the size it is shown at on a sharp screen.
        isReadyMade: true,
      }),
    },
  ]),
);
