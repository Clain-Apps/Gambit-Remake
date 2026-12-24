import type { GameImage } from "@/client/asset-preloading/game-image";
import type { Physique } from "@/shared-types/game/fighter";
import type { FighterFrame } from "../fighter-frames";
import { findJointedBody } from "./jointed-fighter-pictures";
import { findJointedLayout } from "./find-jointed-layout";
import type { PlacedBodyPart } from "./lay-out-jointed-fighter";

// The same fighter as jointed-fighter.tsx, on a canvas: he stands on the origin, and is one unit tall.
export function drawJointedFighter(
  context: CanvasRenderingContext2D,
  { physique, head, frame }: { physique: Physique; head: GameImage; frame: FighterFrame },
  findPicture: (image: GameImage) => HTMLImageElement | undefined,
): void {
  const bodyPicture = findPicture(findJointedBody(physique));
  const headPicture = findPicture(head);
  if (bodyPicture === undefined || headPicture === undefined) return;
  const layout = findJointedLayout(physique, frame);

  function drawPart(picture: HTMLImageElement, { outline, matrix }: PlacedBodyPart): void {
    context.save();
    context.transform(...matrix);
    context.clip(new Path2D(outline));
    context.drawImage(picture, 0, 0);
    context.restore();
  }

  layout.behindHead.forEach((part) => drawPart(bodyPicture, part));
  context.save();
  context.transform(...layout.headMatrix);
  context.drawImage(headPicture, 0, 0, 1, 1);
  context.restore();
  layout.inFrontOfHead.forEach((part) => drawPart(bodyPicture, part));
}
