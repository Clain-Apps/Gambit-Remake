import type { GameImage } from "@/client/asset-preloading/game-image";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import { fighterFrames, type FighterFrame } from "../fighter-art/fighter-frames";
import { groundY, measureFrame, standingPixels } from "../fighter-art/painted-poses";
import {
  freshCondition,
  listPicturesInFight,
  pictureFighter,
  type VisibleCondition,
} from "../fighter-art/picture-fighter";
import { findAshSprite } from "./ash/ash";
import { findBaldManSprite } from "./bald-man/bald-man";
import { createModelSprite } from "./blender-model/model-sprite";
import { createPictureSprite, type FighterSprite } from "./fighter-sprite";
import { findOriginalSprite } from "./original-game/original-game";
import { findPaintedManSprite } from "./painted-men/painted-men";
import { createRookSprite } from "./rook/rook";
import { createStickFigureSprite } from "./stick-figure/stick-figure-sprite";

// How a fighter of any generation looks in a frame.
export function readFighterSprite(
  look: FighterLook,
  frame: FighterFrame,
  condition: VisibleCondition = freshCondition,
  spirit?: number,
): FighterSprite {
  switch (look.generation) {
    case "original-game":
      return findOriginalSprite(look.body, frame);
    case "stick-figure":
      return createStickFigureSprite(look, frame);
    case "painted-men":
      return findPaintedManSprite(look.body, frame);
    case "ash":
      return findAshSprite(frame);
    case "rook":
      return createRookSprite(look.body, frame, spirit);
    case "bald-man":
      return findBaldManSprite(look.body, frame);
    case "layered":
      return createLayeredSprite(look, frame, condition);
    case "blender-model":
      return createModelSprite(look.body, frame, condition);
  }
}

// Every picture a fight may need of somebody.
export function listFighterImages(look: FighterLook): GameImage[] {
  if (look.generation === "layered") {
    return listPicturesInFight(look).map(({ image }) => image);
  }
  return [...new Set(fighterFrames.flatMap((frame) => readFighterSprite(look, frame).images))];
}

// The layered pictures are measured in pixels of the canvas they were painted on.
function createLayeredSprite(
  look: FighterLook,
  frame: FighterFrame,
  condition: VisibleCondition,
): FighterSprite {
  const { layers, missingArt } = pictureFighter(look, frame, condition);
  const { box, feetX, face } = measureFrame(frame);
  function acrossFromFeet(x: number): number {
    return (x - feetX) / standingPixels;
  }
  function downFromFloor(y: number): number {
    return (y - groundY) / standingPixels;
  }
  return createPictureSprite(
    layers.map(({ image, place, opacity }) => ({
      image,
      opacity,
      x: acrossFromFeet(place.x),
      y: downFromFloor(place.y),
      width: place.width / standingPixels,
      height: place.height / standingPixels,
    })),
    {
      box: {
        left: acrossFromFeet(box.x),
        top: downFromFloor(box.y),
        width: box.width / standingPixels,
        height: box.height / standingPixels,
      },
      face: { across: acrossFromFeet(face.x), up: -downFromFloor(face.y) },
      missingArt,
    },
  );
}
