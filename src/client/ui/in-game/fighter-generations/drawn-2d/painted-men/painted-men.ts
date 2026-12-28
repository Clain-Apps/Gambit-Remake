import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import type { FighterBody, FighterLook } from "@/shared-types/game/fighter-look";
import type { FighterFrame } from "../../../fighter-art/fighter-frames";
import { readBodySteps } from "../../read-body-steps";
import { measurePaintedFrame } from "./measure-painted-frame";
import { createPaintedFrameSprite, readPaintedFrame, type PaintedFrame } from "./painted-frames";

// The first painted fighters: five men, each with a picture for every frame.
type PaintedMan = "copper" | "curls" | "teal" | "topknot" | "violet";

const sources = import.meta.glob<StaticImageData>("./pictures/*/*.webp", {
  eager: true,
  import: "default",
});

const pictures = new Map(
  Object.entries(sources).map(([file, source]) => {
    const name = file.replace("./pictures/", "").replace(".webp", "");
    const isFace = name.includes("/face-");
    const image = registerImage({
      source,
      neededFor: /(face-neutral|stand-tall)$/.test(name) ? "game-start" : "in-game",
      width: isFace ? 192 : undefined,
      isReadyMade: !isFace,
    });
    return [name, image];
  }),
);

// Strength, then fitness, each from step 1 to 5. Only five men are painted, so neighbours share one.
const slight: PaintedMan[] = ["teal", "teal", "teal", "topknot", "topknot"];
const ordinary: PaintedMan[] = ["curls", "curls", "curls", "topknot", "topknot"];
const big: PaintedMan[] = ["copper", "copper", "violet", "violet", "violet"];
const menByBody = [slight, slight, ordinary, big, big];

function choosePaintedMan(body: FighterBody): PaintedMan {
  const { strength, fitness } = readBodySteps(body);
  return menByBody[strength - 1][fitness - 1];
}

function findPicture(man: PaintedMan, name: string): GameImage {
  return pictures.get(`${man}/${name}`)!;
}

export function readPaintedManSprite({ body }: FighterLook, frame: FighterFrame) {
  const man = choosePaintedMan(body);
  const painted = readPaintedFrame(frame);
  const size = measurePaintedFrame(
    painted,
    (name: PaintedFrame) => findPicture(man, name).attributes,
  );
  return createPaintedFrameSprite(findPicture(man, painted), painted, size);
}

export function findPaintedManFace(body: FighterBody, temper: string): GameImage {
  return findPicture(choosePaintedMan(body), `face-${temper}`);
}
