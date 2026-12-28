import type { FighterLook } from "@/shared-types/game/fighter-look";
import type { FighterFrame } from "../../../fighter-art/fighter-frames";
import { groundY, measureFrame, standingPixels } from "../../../fighter-art/painted-poses";
import { pictureFighter, type VisibleCondition } from "../../../fighter-art/picture-fighter";
import { createPictureSprite, type FighterSprite } from "../../fighter-sprite";

// The layered pictures are measured in pixels of the canvas they were painted on.
export function readLayeredSprite(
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
