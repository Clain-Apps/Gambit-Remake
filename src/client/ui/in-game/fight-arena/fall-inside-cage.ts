import { readFighterSprite } from "@/client/ui/in-game/fighter-generations/read-fighter-sprite";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import { millisecondsBeforeLying } from "./choose-fighter-frame";
import { standingHeight } from "./fighter-figure";
import type { FighterInVenue } from "./follow-fight";
import type { VenueName } from "./venues/fight-venues";
import { keepBodyOnFloor, type BodyReach } from "./venues/keep-body-on-floor";
import { measureScaleOnFloor } from "./venues/place-on-painted-floor";

// The stick figure lies flatter and longer than the others. In shares of the standing height.
const plainBody = { left: 0.725, right: 0.725, up: 0.3 };

// A fight only keeps the feet inside the cage, and somebody lying down takes up far more room than
// that. So whoever is knocked out near the fence falls away from it, and is far enough from it by the
// time they lie down. This only changes where they are drawn, never the fight.
export function fallInsideCage(
  fighter: FighterInVenue,
  // Null for a stick figure.
  look: FighterLook | null,
  venue: VenueName,
): FighterInVenue {
  if (fighter.pose !== "knocked-out") return fighter;
  const resting = keepBodyOnFloor(venue, fighter, measureLyingBody(look, fighter.facing));
  const share = Math.min(1, fighter.millisecondsInPose / millisecondsBeforeLying);
  const x = fighter.x + (resting.x - fighter.x) * share;
  const y = fighter.y + (resting.y - fighter.y) * share;
  return { ...fighter, x, y, scale: measureScaleOnFloor(venue, y) };
}

export function measureLyingBody(
  look: FighterLook | null,
  facing: FighterInVenue["facing"],
): BodyReach {
  const { left, right, up } =
    look === null || look.generation === "stick-figure" ? plainBody : measureDrawnBody(look);
  return {
    left: (facing === "right" ? left : right) * standingHeight,
    right: (facing === "right" ? right : left) * standingHeight,
    up: up * standingHeight,
  };
}

function measureDrawnBody(look: FighterLook): BodyReach {
  const { box } = readFighterSprite(look, "lying-down");
  // Never more room than the stick figure needs, which is as much as every floor can give.
  return {
    left: Math.min(plainBody.left, -box.left),
    right: Math.min(plainBody.right, box.left + box.width),
    up: Math.min(plainBody.up, box.height),
  };
}
