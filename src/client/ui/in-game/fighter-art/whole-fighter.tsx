import type { FighterLook } from "@/shared-types/game/fighter-look";
import type { FighterFrame } from "./fighter-frames";
import { FighterLayers } from "./fighter-layers";
import { measureFrame } from "./painted-poses";
import { pictureFighter, type VisibleCondition } from "./picture-fighter";

// A fighter from head to toe, outside a fight. They fill the height they are given.
export function WholeFighter({
  look,
  frame,
  condition,
  className,
}: {
  look: FighterLook;
  frame: FighterFrame;
  condition?: VisibleCondition;
  className?: string;
}) {
  const { x, y, width, height } = measureFrame(frame).box;
  return (
    <svg
      className={className}
      viewBox={`${x} ${y} ${width} ${height}`}
      overflow="visible"
      aria-hidden="true"
    >
      <FighterLayers layers={pictureFighter(look, frame, condition).layers} />
    </svg>
  );
}
