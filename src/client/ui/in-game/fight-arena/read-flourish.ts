import type { FighterAtTime } from "./read-fight-at";

// What makes a skillful move look better than the ordinary one: a leap behind a punch or a kick, a
// backflip out of the way, and a shove with a block. It moves the whole body, so that it works for
// every generation of fighter.
export type Flourish = {
  // Shares of the standing height. Forwards is the way the fighter faces.
  forwards: number;
  up: number;
  // Degrees about the middle of the body. Negative turns backwards.
  spin: number;
};

const leapHeight = 0.2;
const flipHeight = 0.4;
const shoveDistance = 0.16;

// Null unless they are in the middle of a skillful move.
export function readFlourish({
  pose,
  strike,
  isSkillful = false,
  millisecondsInPose,
  poseMilliseconds,
}: Pick<
  FighterAtTime,
  "pose" | "strike" | "isSkillful" | "millisecondsInPose" | "poseMilliseconds"
>): Flourish | null {
  if (strike !== null) {
    if (!strike.isSkillful) return null;
    // Back on their feet a little before the arm or leg is back.
    const share = strike.milliseconds / (strike.lasts * 0.85);
    return { forwards: 0, up: leapHeight * riseAndFall(share), spin: 0 };
  }
  if (!isSkillful) return null;
  const share = Math.min(1, millisecondsInPose / poseMilliseconds);
  switch (pose) {
    case "dodging":
      return { forwards: 0, up: flipHeight * riseAndFall(share), spin: -360 * easeInOut(share) };
    case "blocking":
      return { forwards: shoveDistance * riseAndFall(share * 1.6), up: 0, spin: 0 };
    // Winding up, which the glow already shows.
    default:
      return { forwards: 0, up: 0, spin: 0 };
  }
}

function riseAndFall(share: number): number {
  return share >= 1 ? 0 : Math.sin(share * Math.PI);
}

function easeInOut(share: number): number {
  return (1 - Math.cos(share * Math.PI)) / 2;
}
