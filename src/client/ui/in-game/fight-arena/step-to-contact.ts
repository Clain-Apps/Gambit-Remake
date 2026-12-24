import type { FighterAtTime } from "./read-fight-at";

// How far apart two fighters stand when the painted fist or foot meets the jaw, as a share of their
// standing height.
const distanceAtContact = 0.465;

// More than this would look like a jump.
const longestStep = 0.3;

// How far to draw an attacker from where they really stand, so that their blow meets whoever it was
// for. Positive is to the right. A dodged or missed attack, or one that is over, needs no step.
export function measureStepToContact(
  attacker: FighterAtTime,
  fighters: FighterAtTime[],
  standingHeight: number,
): number {
  const { millisecondsSinceAttack, millisecondsInPose, struckId } = attacker;
  const target = fighters.find(({ fighter }) => fighter.id === struckId);
  if (target === undefined || millisecondsSinceAttack > millisecondsInPose) return 0;
  const direction = attacker.facing === "right" ? 1 : -1;
  const distance = (target.x - attacker.x) * direction;
  const longest = longestStep * standingHeight;
  const step = distance - distanceAtContact * standingHeight;
  return direction * Math.min(longest, Math.max(-longest, step));
}
