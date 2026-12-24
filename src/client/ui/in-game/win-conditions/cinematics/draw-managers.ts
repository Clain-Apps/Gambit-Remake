import type { ManagerIdentity } from "@/shared-types/game/win-conditions";
import type { Stage } from "./cinematic";
import {
  backdrops,
  findManagerImage,
  findManagerPicture,
  type ManagerPose,
} from "./cinematic-pictures";
import { drawBackdrop, drawPerson, drawPortraitPanel, drawRain } from "./draw-scenery";

export type Room = "cityOffice" | "redOffice" | "garage";

const slowZoomPerSecond = 0.035;
// Keeps a head in view on a wide screen.
const widestPersonShare = 0.62;

// A manager in a room, while the camera slowly moves in. With nobody, the room is empty.
// Somebody who has not been painted in poses appears as their portrait.
export function drawManager(
  stage: Stage,
  seconds: number,
  manager: ManagerIdentity | undefined,
  pose: ManagerPose,
  { room, size = 1.2, middle }: { room: Room; size?: number; middle?: number },
): void {
  const zoom = 1 + seconds * slowZoomPerSecond;
  const posedPicture = manager && findManagerPicture(manager.portrait, pose);
  const portrait = manager && findManagerImage(manager.portrait);
  if (posedPicture === undefined && portrait !== undefined) {
    drawPortraitPanel(stage, portrait, backdrops[room], zoom);
    return;
  }
  drawBackdrop(stage, backdrops[room], { zoom, focus: room === "cityOffice" ? 0.5 : 0.45 });
  if (room === "cityOffice") drawRain(stage, seconds, 90);
  drawPerson(stage, posedPicture, {
    size: Math.min(stage.width, stage.height * widestPersonShare) * size * zoom,
    middle,
    bottom: 0.97,
  });
}
