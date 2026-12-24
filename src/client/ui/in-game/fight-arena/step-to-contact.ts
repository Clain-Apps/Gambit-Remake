import type { FighterAtTime } from "./read-fight-at";

// How far apart two fighters stand when the painted fist or foot meets the jaw, as a share of their
// standing height.
const distanceAtContact = 0.465;

// More than this would look like a jump.
const longestStep = 0.3;

// How far to draw an attacker from where they really stand, so that their blow meets whoever it was
// for. Positive is to the right. Both are given as they stood when it did.
export function measureStepToContact(
  attacker: Pick<FighterAtTime, "x" | "facing">,
  target: Pick<FighterAtTime, "x">,
  standingHeight: number,
): number {
  const direction = attacker.facing === "right" ? 1 : -1;
  const distance = (target.x - attacker.x) * direction;
  const longest = longestStep * standingHeight;
  const step = distance - distanceAtContact * standingHeight;
  return direction * Math.min(longest, Math.max(-longest, step));
}
