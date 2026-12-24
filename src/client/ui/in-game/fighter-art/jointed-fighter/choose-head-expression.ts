import type { FighterFrame } from "../fighter-frames";
import type { HeadExpression } from "./jointed-fighter-pictures";

const highestSpirit = 5;
const painfulFrames: FighterFrame[] = ["hit", "fall-to-knees", "fall-back", "lying-down"];

// A blow or a rampage shows for as long as it lasts. After that the face follows the spirit again.
export function chooseHeadExpression(
  frame: FighterFrame,
  spirit: number,
  isRampaging: boolean,
): HeadExpression {
  if (painfulFrames.includes(frame)) return "flinching";
  if (isRampaging || frame === "rampage") return "rampaging";
  return readSpiritExpression(spirit);
}

export function readSpiritExpression(spirit: number): HeadExpression {
  const step = Math.min(highestSpirit, Math.max(0, Math.round(spirit)));
  return `spirit-${step}` as HeadExpression;
}
