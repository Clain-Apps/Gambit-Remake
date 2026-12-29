import type { ModelGeneration } from "../model-3d/model-files";
import type { FighterGeneration, FighterLook } from "@/shared-types/game/fighter-look";
import type { FighterFrame } from "../../fighter-art/fighter-frames";
import type { VisibleCondition } from "../../fighter-art/picture-fighter";
import type { FighterSprite } from "../fighter-sprite";
import { readAshSprite } from "./ash/ash";
import { readBaldManSprite } from "./bald-man/bald-man";
import { readLayeredSprite } from "./layered/layered-sprite";
import { readOriginalSprite } from "./original-game/original-game";
import { readPaintedManSprite } from "./painted-men/painted-men";
import { readRookSprite } from "./rook/rook";
import { readStickFigureSprite } from "./stick-figure/stick-figure-sprite";

export type DrawnGeneration = Exclude<FighterGeneration, ModelGeneration>;

// What every 2D generation answers: the picture of one frame. Each takes only what it needs.
type ReadSprite = (
  look: FighterLook,
  frame: FighterFrame,
  condition: VisibleCondition,
  spirit?: number,
) => FighterSprite;

export const drawnSprites: Record<DrawnGeneration, ReadSprite> = {
  "original-game": readOriginalSprite,
  "stick-figure": readStickFigureSprite,
  "painted-men": readPaintedManSprite,
  ash: readAshSprite,
  rook: readRookSprite,
  "bald-man": readBaldManSprite,
  layered: readLayeredSprite,
};
