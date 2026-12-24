import type { ManagerIdentity } from "@/shared-types/game/win-conditions";
import type { Stage } from "./cinematic";
import { backdrops, findManagerPicture, type ManagerPose } from "./cinematic-pictures";
import { drawBackdrop, drawPerson, drawRain } from "./draw-scenery";

export type Room = "cityOffice" | "redOffice" | "garage";

const slowZoomPerSecond = 0.035;

// A manager in a room, while the camera slowly moves in. With nobody, the room is empty.
export function drawManager(
  stage: Stage,
  seconds: number,
  manager: ManagerIdentity | undefined,
  pose: ManagerPose,
  { room, size = 1.2, middle }: { room: Room; size?: number; middle?: number },
): void {
  const zoom = 1 + seconds * slowZoomPerSecond;
  drawBackdrop(stage, backdrops[room], { zoom, focus: room === "cityOffice" ? 0.5 : 0.45 });
  if (room === "cityOffice") drawRain(stage, seconds, 90);
  if (manager === undefined) return;
  drawPerson(stage, findManagerPicture(manager.portrait, pose), {
    size: stage.width * size * zoom,
    middle,
    bottom: 0.97,
  });
}
