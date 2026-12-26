import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import { FighterLayers } from "@/client/ui/in-game/fighter-art/fighter-layers";
import {
  groundY,
  measureFrame,
  standingPixels,
} from "@/client/ui/in-game/fighter-art/painted-poses";
import type { FighterLayer } from "@/client/ui/in-game/fighter-art/picture-fighter";
import type { Facing } from "@/shared-types/game/fight-recording";

// A painted fighter, standing on the point where their feet are.
export function PaintedFighter({
  layers,
  frame,
  facing,
  standingHeight,
}: {
  layers: FighterLayer[];
  frame: FighterFrame;
  facing: Facing;
  standingHeight: number;
}) {
  const scale = (standingHeight / standingPixels).toFixed(5);
  // The art faces right, and is turned round about the feet.
  const across = facing === "left" ? `-${scale}` : scale;
  return (
    <g transform={`scale(${across} ${scale}) translate(${-measureFrame(frame).feetX} ${-groundY})`}>
      <FighterLayers layers={layers} />
    </g>
  );
}
