import type { FighterAtTime, Strike } from "./read-fight-at";

// How the painted picture is moved about, so that a few pictures make a living fighter: it winds up,
// lunges, recoils, and bobs with every step. Like the frames, it only follows from the recording and
// the time.
export type BodyMotion = {
  // Shares of the standing height. Forwards is the way the fighter faces.
  forwards: number;
  up: number;
  // Degrees about the feet. Positive leans forwards.
  lean: number;
  // How much wider and taller than the picture.
  width: number;
  height: number;
};

const still: BodyMotion = { forwards: 0, up: 0, lean: 0, width: 1, height: 1 };

const windUps = {
  punch: { forwards: -0.035, lean: -5, height: 0.975 },
  kick: { forwards: -0.05, lean: -9, height: 0.95 },
};

// Units of the arena in a second. Ordinary walking and a flat-out charge.
const walkingSpeed = 45;
const chargingSpeed = 110;
// Feet meet the ground twice in every round of the four walking pictures.
const distancePerStep = 25;

export function readBodyMotion(fighterAtTime: FighterAtTime): BodyMotion {
  const { pose, millisecondsInPose, poseMilliseconds, strike } = fighterAtTime;
  if (strike !== null) return throwStrike(strike);
  switch (pose) {
    case "punch-wind-up":
      return windUp(windUps.punch, millisecondsInPose / poseMilliseconds);
    case "kick-wind-up":
      return windUp(windUps.kick, millisecondsInPose / poseMilliseconds);
    case "taking-hit":
    case "flinching":
      return recoil(millisecondsInPose, { back: 0.1, lean: -13 });
    case "blocking":
      return recoil(millisecondsInPose, { back: 0.045, lean: -4 });
    case "dodging":
      return slipAway(millisecondsInPose, poseMilliseconds);
    case "knocked-out":
      return recoil(millisecondsInPose, { back: 0.08, lean: -16 });
    case "walking":
    case "running":
    case "backing-away":
      return step(fighterAtTime);
    case "stunned":
      return sway(millisecondsInPose);
    case "standing":
    case "defending":
    case "recovering":
      return breathe(millisecondsInPose, pose === "recovering" ? 900 : 1500);
    default:
      return still;
  }
}

// How far out the arm or leg is, from 0 to 1. It shoots out, stays out for the whole blow, and comes
// back quickly at the end.
export function readReach({ milliseconds, arrivesAfter, lasts }: Strike): number {
  const goingOut = easeOut(milliseconds / (arrivesAfter * 0.6));
  const comingBack = limitToShare((milliseconds - lasts * 0.82) / (lasts * 0.18));
  return goingOut * (1 - comingBack ** 2);
}

function throwStrike(strike: Strike): BodyMotion {
  const { kind, milliseconds, arrivesAfter } = strike;
  const start = windUps[kind];
  const reach = readReach(strike);
  // A jolt as it arrives, gone in a tenth of a second.
  const sinceArrival = milliseconds - arrivesAfter;
  const jolt = sinceArrival < 0 ? 0 : fade(sinceArrival, 45);
  return {
    forwards: start.forwards + reach * (0.075 - start.forwards) - jolt * 0.02,
    up: 0,
    lean: start.lean * (1 - reach) + (kind === "punch" ? 4 : -2) * reach,
    width: 1 + 0.05 * reach * (sinceArrival < 0 ? 1 : jolt),
    height: start.height + (1 - start.height) * reach,
  };
}

function windUp(furthest: (typeof windUps)["punch"], share: number): BodyMotion {
  const amount = easeOut(share);
  return {
    ...still,
    forwards: furthest.forwards * amount,
    lean: furthest.lean * amount,
    height: 1 - (1 - furthest.height) * amount,
  };
}

// Knocked back at once, and slower on the way up again.
function recoil(milliseconds: number, { back, lean }: { back: number; lean: number }): BodyMotion {
  const amount = easeOut(milliseconds / 45) * fade(Math.max(0, milliseconds - 45), 170);
  return { ...still, forwards: -back * amount, lean: lean * amount };
}

function slipAway(milliseconds: number, lasts: number): BodyMotion {
  const goingBack = easeOut(milliseconds / 90);
  const returning = limitToShare((milliseconds - lasts + 200) / 200);
  const amount = goingBack * (1 - returning);
  return { ...still, forwards: -0.06 * amount, lean: -9 * amount, height: 1 - 0.09 * amount };
}

// The faster they move, the further they lean into it and the higher every step bounces. Going
// backwards they lean away, with short flat steps.
function step({ speed, isGoingBackwards, distanceInPose, millisecondsInPose }: FighterAtTime) {
  const hurry = limitToShare((speed - walkingSpeed) / (chargingSpeed - walkingSpeed));
  const movement = limitToShare(speed / walkingSpeed);
  const started = easeOut(millisecondsInPose / 120);
  const stepsTaken = distanceInPose / distancePerStep;
  const bounce = Math.abs(Math.sin(stepsTaken * Math.PI));
  const sway = Math.sin(stepsTaken * Math.PI);
  const lean = isGoingBackwards ? -3.5 : 2 + 9 * hurry;
  const bounceHeight = isGoingBackwards ? 0.01 : 0.014 + 0.03 * hurry;
  return {
    ...still,
    up: bounceHeight * bounce * movement,
    lean: (lean + sway * (1.2 + hurry)) * movement * started,
    height: 1 - 0.02 * (1 - bounce) * movement,
  };
}

function breathe(milliseconds: number, breathMilliseconds: number): BodyMotion {
  const breath = (1 - Math.cos((milliseconds / breathMilliseconds) * 2 * Math.PI)) / 2;
  return { ...still, height: 1 - 0.012 * breath };
}

// Rocks on their feet, not sure which way is up.
function sway(milliseconds: number): BodyMotion {
  return { ...still, lean: 5 * Math.sin((milliseconds / 420) * 2 * Math.PI) };
}

function easeOut(share: number): number {
  return 1 - (1 - limitToShare(share)) ** 3;
}

function fade(milliseconds: number, slowness: number): number {
  return Math.exp(-milliseconds / slowness);
}

function limitToShare(value: number): number {
  return Math.min(1, Math.max(0, value));
}
