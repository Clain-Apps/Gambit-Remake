import type { FighterLook } from "@/shared-types/game/fighter-look";
import type { FighterFrame } from "./fighter-frames";
import { readFighterSprite } from "../fighter-generations/read-fighter-sprite";
import type { VisibleCondition } from "./picture-fighter";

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
  const { box, picture } = readFighterSprite(look, frame, condition);
  return (
    <svg
      className={className}
      viewBox={[box.left, box.top, box.width, box.height].join(" ")}
      overflow="visible"
      aria-hidden="true"
    >
      {picture}
    </svg>
  );
}
