import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import { fighterBodies } from "@/client/ui/in-game/fighter-art/fighter-pictures";
import { measureFighterFrame } from "@/client/ui/in-game/fighter-art/measure-fighter-frame";
import type { Facing } from "@/shared-types/game/fight-recording";
import type { FighterPortrait } from "@/shared-types/game/portrait";

// One painted frame, standing on the point where the fighter's feet are.
export function PaintedFighter({
  portrait,
  frame,
  facing,
  standingHeight,
}: {
  portrait: FighterPortrait;
  frame: FighterFrame;
  facing: Facing;
  standingHeight: number;
}) {
  const { height, width, stepForward } = measureFighterFrame(portrait, frame);
  return (
    <image
      href={fighterBodies[portrait][frame].attributes.src}
      x={(stepForward - width / 2) * standingHeight}
      y={-height * standingHeight}
      width={width * standingHeight}
      height={height * standingHeight}
      // The art faces right, and is turned round about the feet.
      transform={facing === "left" ? "scale(-1 1)" : undefined}
    />
  );
}
