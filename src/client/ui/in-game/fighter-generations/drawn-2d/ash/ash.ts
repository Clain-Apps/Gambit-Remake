import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import type { FighterFrame } from "../../../fighter-art/fighter-frames";
import {
  createPaintedFrameSprite,
  readPaintedFrame,
  type PaintedFrame,
} from "../painted-men/painted-frames";
import frameSizes from "./pictures/frame-sizes.json";

// Ash, the one man whose frames were all painted at one scale, so his come with their exact sizes.
const sources = import.meta.glob<StaticImageData>("./pictures/*.webp", {
  eager: true,
  import: "default",
});

const pictures = new Map(
  Object.entries(sources).map(([file, source]) => {
    const name = file.replace("./pictures/", "").replace(".webp", "");
    const isFace = name.startsWith("face-");
    const image = registerImage({
      source,
      neededFor: /^(face-neutral|stand-tall)$/.test(name) ? "game-start" : "in-game",
      width: isFace ? 192 : undefined,
      isReadyMade: !isFace,
    });
    return [name, image];
  }),
);

export function readAshSprite(_look: FighterLook, frame: FighterFrame) {
  const painted: PaintedFrame = readPaintedFrame(frame);
  return createPaintedFrameSprite(pictures.get(painted)!, painted, frameSizes[painted]);
}

export function findAshFace(temper: string): GameImage {
  return pictures.get(`face-${temper}`)!;
}
