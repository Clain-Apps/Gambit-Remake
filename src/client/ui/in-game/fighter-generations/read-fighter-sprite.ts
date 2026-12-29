import type { GameImage } from "@/client/asset-preloading/game-image";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import { fighterFrames, type FighterFrame } from "../fighter-art/fighter-frames";
import {
  freshCondition,
  listPicturesInFight,
  type VisibleCondition,
} from "../fighter-art/picture-fighter";
import { drawnSprites } from "./drawn-2d/read-drawn-sprite";
import type { FighterSprite } from "./fighter-sprite";
import { isModelGeneration } from "./model-3d/model-files";
import { createModelSprite } from "./model-3d/model-sprite";

// A still of a fighter of any generation, in 2D or from the 3D model.
export function readFighterSprite(
  look: FighterLook,
  frame: FighterFrame,
  condition: VisibleCondition = freshCondition,
  spirit?: number,
): FighterSprite {
  const { generation } = look;
  if (isModelGeneration(generation)) {
    return createModelSprite(generation, look.body, frame, condition);
  }
  return drawnSprites[generation](look, frame, condition, spirit);
}

// Every picture a fight may need of somebody.
export function listFighterImages(look: FighterLook): GameImage[] {
  if (look.generation === "layered") {
    return listPicturesInFight(look).map(({ image }) => image);
  }
  return [...new Set(fighterFrames.flatMap((frame) => readFighterSprite(look, frame).images))];
}
