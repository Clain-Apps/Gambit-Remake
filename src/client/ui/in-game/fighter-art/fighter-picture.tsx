import { GamePicture } from "@/client/ui/game-picture";
import { isAnyBodyPortrait } from "@/shared-game-rules/fighter-physique";
import type { FighterFrame } from "./fighter-frames";
import type { FighterLook } from "./fighter-look";
import { fighterBodies } from "./fighter-pictures";
import { chooseHeadExpression } from "./jointed-fighter/choose-head-expression";
import { findJointedLayout } from "./jointed-fighter/find-jointed-layout";
import { JointedFighter } from "./jointed-fighter/jointed-fighter";
import { findHead } from "./jointed-fighter/jointed-fighter-pictures";

const calmSpirit = 2;

// A still picture of a fighter from head to toe, for anywhere outside the arena.
export function FighterPicture({
  look: { portrait, physique },
  frame,
  className,
}: {
  look: FighterLook;
  frame: FighterFrame;
  className?: string;
}) {
  if (!isAnyBodyPortrait(portrait)) {
    return <GamePicture image={fighterBodies[portrait][frame]} className={className} />;
  }
  const { left, top, width, height } = findJointedLayout(physique, frame).bounds;
  return (
    <svg
      viewBox={[left, top, width, height].map((length) => length.toFixed(4)).join(" ")}
      className={className}
      aria-hidden="true"
    >
      <JointedFighter
        physique={physique}
        head={findHead(portrait, chooseHeadExpression(frame, calmSpirit, false))}
        frame={frame}
      />
    </svg>
  );
}
