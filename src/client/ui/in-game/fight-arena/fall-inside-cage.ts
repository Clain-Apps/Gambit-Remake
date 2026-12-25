import { measureFighterFrame } from "@/client/ui/in-game/fighter-art/measure-fighter-frame";
import type { FighterPortrait } from "@/shared-types/game/portrait";
import { millisecondsBeforeLying } from "./choose-fighter-frame";
import { standingHeight } from "./fighter-figure";
import type { FighterInVenue } from "./follow-fight";
import type { VenueName } from "./venues/fight-venues";
import { keepBodyOnFloor, type BodyReach } from "./venues/keep-body-on-floor";
import { measureScaleOnFloor } from "./venues/place-on-painted-floor";

// The plain figure lies flatter and longer than the painted ones. In shares of the standing height.
const plainBody = { width: 1.45, height: 0.3, stepForward: 0 };

// A fight only keeps the feet inside the cage, and somebody lying down takes up far more room than
// that. So whoever is knocked out near the fence falls away from it, and is far enough from it by the
// time they lie down. This only changes where they are drawn, never the fight.
export function fallInsideCage(
  fighter: FighterInVenue,
  portrait: FighterPortrait | null,
  venue: VenueName,
): FighterInVenue {
  if (fighter.pose !== "knocked-out") return fighter;
  const resting = keepBodyOnFloor(venue, fighter, measureLyingBody(portrait, fighter.facing));
  const share = Math.min(1, fighter.millisecondsInPose / millisecondsBeforeLying);
  const x = fighter.x + (resting.x - fighter.x) * share;
  const y = fighter.y + (resting.y - fighter.y) * share;
  return { ...fighter, x, y, scale: measureScaleOnFloor(venue, y) };
}

export function measureLyingBody(
  portrait: FighterPortrait | null,
  facing: FighterInVenue["facing"],
): BodyReach {
  const { width, height, stepForward } =
    portrait === null ? plainBody : measureFighterFrame(portrait, "lying-down");
  const middle = facing === "right" ? stepForward : -stepForward;
  return {
    left: (width / 2 - middle) * standingHeight,
    right: (width / 2 + middle) * standingHeight,
    up: height * standingHeight,
  };
}
