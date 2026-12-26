import { measureFrame, standingPixels } from "@/client/ui/in-game/fighter-art/painted-poses";
import { millisecondsBeforeLying } from "./choose-fighter-frame";
import { standingHeight } from "./fighter-figure";
import type { FighterInVenue } from "./follow-fight";
import type { VenueName } from "./venues/fight-venues";
import { keepBodyOnFloor, type BodyReach } from "./venues/keep-body-on-floor";
import { measureScaleOnFloor } from "./venues/place-on-painted-floor";

// The plain figure lies flatter and longer than the painted ones. In shares of the standing height.
const plainBody = { left: 0.725, right: 0.725, up: 0.3 };

// A fight only keeps the feet inside the cage, and somebody lying down takes up far more room than
// that. So whoever is knocked out near the fence falls away from it, and is far enough from it by the
// time they lie down. This only changes where they are drawn, never the fight.
export function fallInsideCage(
  fighter: FighterInVenue,
  isPainted: boolean,
  venue: VenueName,
): FighterInVenue {
  if (fighter.pose !== "knocked-out") return fighter;
  const resting = keepBodyOnFloor(venue, fighter, measureLyingBody(isPainted, fighter.facing));
  const share = Math.min(1, fighter.millisecondsInPose / millisecondsBeforeLying);
  const x = fighter.x + (resting.x - fighter.x) * share;
  const y = fighter.y + (resting.y - fighter.y) * share;
  return { ...fighter, x, y, scale: measureScaleOnFloor(venue, y) };
}

export function measureLyingBody(isPainted: boolean, facing: FighterInVenue["facing"]): BodyReach {
  const { left, right, up } = isPainted ? measurePaintedBody() : plainBody;
  return {
    left: (facing === "right" ? left : right) * standingHeight,
    right: (facing === "right" ? right : left) * standingHeight,
    up: up * standingHeight,
  };
}

function measurePaintedBody(): BodyReach {
  const { box, feetX } = measureFrame("lying-down");
  return {
    left: (feetX - box.x) / standingPixels,
    right: (box.x + box.width - feetX) / standingPixels,
    up: box.height / standingPixels,
  };
}
