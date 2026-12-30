import type { FighterLook } from "@/shared-types/game/fighter-look";
import {
  choosePaintedFace,
  paintedExpressions,
  type FighterExpression,
} from "./fighter-expressions";
import type { FighterFrame } from "./fighter-frames";
import { fighterPictures, type FighterPicture } from "./fighter-pictures";
import { framePictures, isBroad, type PaintedPose } from "./painted-poses";

// What this week has done to a fighter, as far as anybody can see.
export type VisibleCondition = {
  expression: FighterExpression;
  // From 0 for dry to 1 for dripping.
  sweat: number;
  isBruised: boolean;
  wasAssaulted: boolean;
};

export const freshCondition: VisibleCondition = {
  expression: "neutral",
  sweat: 0,
  isBruised: false,
  wasAssaulted: false,
};

export type FighterLayer = FighterPicture & { opacity: number };

export type PicturedFighter = {
  // From the back to the front.
  layers: FighterLayer[];
  // What to say about the art that is missing, or null when everything is right.
  missingArt: string | null;
};

// Which pictures show a fighter in a frame, and what of them has not been painted yet.
export function pictureFighter(
  look: FighterLook,
  frame: FighterFrame,
  condition: VisibleCondition = freshCondition,
): PicturedFighter {
  const { pose, missingArt } = framePictures[frame];
  if (pose === "standing") {
    return {
      layers: layerStandingFighter(look, condition),
      missingArt: describeMissingArt(
        missingArt ?? choosePaintedFace(condition.expression).missingArt,
      ),
    };
  }
  const { name, body, face } = findPosePicture(look, pose);
  const missingPieces = [
    body !== look.body && "body",
    face !== look.face && "face",
    look.shorts !== "fitted" && "shorts",
    look.wraps !== "none" && "wraps",
    condition.sweat > 0 && "sweat",
    (condition.isBruised || condition.wasAssaulted) && "injuries",
  ].filter((piece) => piece !== false);
  return {
    layers: findLayers([name]),
    missingArt: describeMissingArt(
      missingArt ??
        (missingPieces.length === 0 ? undefined : `${missingPieces.join(", ")} in this pose`),
    ),
  };
}

// Every picture a fight may need of somebody.
export function listPicturesInFight(look: FighterLook): FighterPicture[] {
  const layers = [
    ...paintedExpressions.flatMap((expression) =>
      layerStandingFighter(look, { expression, sweat: 1, isBruised: true, wasAssaulted: true }),
    ),
    ...Object.keys(framePictures).flatMap(
      (frame) => pictureFighter(look, frame as FighterFrame).layers,
    ),
  ];
  return [...new Set(layers.map(({ name }) => name))].map((name) => fighterPictures.get(name)!);
}

function layerStandingFighter(
  { body, hair, face, shorts, wraps }: FighterLook,
  { expression, sweat, isBruised, wasAssaulted }: VisibleCondition,
): FighterLayer[] {
  const fit = isBroad(body) ? "broad" : "ordinary";
  const isHandCovered = shorts !== "fitted" && fit === "ordinary";
  return findLayers(
    [
      `bodies/${body}`,
      sweat > 0 && "marks/sweat",
      isBruised && "marks/bruises",
      wasAssaulted && "marks/assault",
      shorts !== "fitted" && `shorts/${shorts}-${fit}`,
      isHandCovered && "hands/near-hand",
      wraps !== "none" && `wraps/${wraps}-${fit}`,
      `heads/${face}-${choosePaintedFace(expression).expression}`,
      hair !== "shaved" && `hair/${hair}`,
    ].filter((name) => name !== false),
  ).map((layer) => (layer.name === "marks/sweat" ? { ...layer, opacity: sweat } : layer));
}

// The closest one there is.
function findPosePicture(
  { body, face, hair }: FighterLook,
  pose: PaintedPose,
): { name: string; body: FighterLook["body"]; face: FighterLook["face"] } {
  const hasBroadPicture = pose === "punch" && isBroad(body);
  const pictureName = hasBroadPicture ? "broad-punch" : pose;
  const ownName = `poses/${pictureName}-${face}-${hair}`;
  const hasOwnFace = fighterPictures.has(ownName);
  return {
    name: hasOwnFace ? ownName : `poses/${pictureName}-young-${hair}`,
    body: hasBroadPicture ? "strength-5-fitness-1" : "strength-3-fitness-3",
    face: hasOwnFace ? face : "young",
  };
}

function findLayers(names: string[]): FighterLayer[] {
  return names.flatMap((name) => {
    const picture = fighterPictures.get(name);
    return picture === undefined ? [] : { ...picture, opacity: 1 };
  });
}

function describeMissingArt(missingArt: string | undefined): string | null {
  return missingArt === undefined ? null : `No art yet: ${missingArt}`;
}
