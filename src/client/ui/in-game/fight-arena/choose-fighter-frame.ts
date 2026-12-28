import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import type { FighterPose } from "@/shared-types/game/fight-recording";
import type { FighterAtTime, Strike } from "./read-fight-at";

// Picks the painted frame for a fighter at one moment, by the same rules for everybody. It only follows from the recording and the
// time, so winding back, pausing and slow motion show exactly the same frames.

// Frames in order, each with the milliseconds it is shown for.
type Motion = {
  frames: [frame: FighterFrame, milliseconds: number][];
  // "once" stays on the last frame, and "stretched" shares out the time the pose really
  // lasted in the same proportions.
  plays: "looped" | "once" | "stretched";
};

// Walking follows the ground covered rather than the clock, so that feet do not slide.
type Stride = { frames: FighterFrame[]; distancePerFrame: number };

const walkFrames: FighterFrame[] = ["walk-1", "walk-2", "walk-3", "walk-4"];

const strides = {
  walking: { frames: walkFrames, distancePerFrame: 12 },
  running: { frames: ["run-1", "run-2", "run-3", "run-4"], distancePerFrame: 14 },
  "backing-away": { frames: ["fighting-stance"], distancePerFrame: 10 },
} satisfies Partial<Record<FighterPose, Stride>>;

// How long somebody who is knocked out is still on their feet or knees.
export const millisecondsBeforeLying = 350;

const motions: Record<Exclude<FighterPose, keyof typeof strides>, Motion> = {
  standing: { frames: [["guard", 1000]], plays: "looped" },
  // The arm or leg is out for as long as the strike lasts, which is longer than these poses. What moves
  // the body before and after is in read-body-motion.ts.
  "punch-wind-up": { frames: [["fighting-stance", 100]], plays: "once" },
  punching: { frames: [["punch", 100]], plays: "once" },
  "kick-wind-up": { frames: [["fighting-stance", 100]], plays: "once" },
  kicking: { frames: [["kick", 100]], plays: "once" },
  defending: {
    frames: [
      ["fighting-stance", 100],
      ["cover-face", 100],
    ],
    plays: "once",
  },
  // The answer to an attack is held until the fighter can act again.
  blocking: { frames: [["block", 100]], plays: "once" },
  dodging: { frames: [["duck", 100]], plays: "once" },
  "taking-hit": { frames: [["hit", 100]], plays: "once" },
  stunned: { frames: [["hold-head", 100]], plays: "once" },
  flinching: {
    frames: [
      ["hit", 420],
      ["fighting-stance", 280],
    ],
    plays: "stretched",
  },
  recovering: {
    frames: [
      ["hands-on-knees", 860],
      ["exhausted", 430],
    ],
    plays: "looped",
  },
  "being-sick": {
    frames: [
      ["hold-mouth", 350],
      ["nauseous", 700],
    ],
    plays: "looped",
  },
  "knocked-out": {
    frames: [
      ["hit", millisecondsBeforeLying / 2],
      ["fall-to-knees", millisecondsBeforeLying / 2],
      ["fall-back", 175],
      ["lying-down", 175],
    ],
    plays: "once",
  },
  victorious: {
    frames: [
      ["stand-tall", 310],
      ["raise-guard", 310],
      ["cheer-one-arm", 310],
      ["cheer-both-arms", 310],
    ],
    plays: "once",
  },
};

const wornOut: Motion = {
  frames: [
    ["exhausted", 1290],
    ["hands-on-knees", 430],
  ],
  plays: "looped",
};

// Still up, but only just. Both start with the worst of it, because nobody stands still for long.
const standingTired: Motion = {
  frames: [
    ["exhausted", 900],
    ["raise-guard", 600],
  ],
  plays: "looped",
};

const standingHurt: Motion = {
  frames: [
    ["hurt-ribs", 800],
    ["guard", 500],
    ["hold-ribs", 800],
    ["guard", 500],
  ],
  plays: "looped",
};

const restingHurt: Motion = {
  frames: [
    ["hurt-ribs", 1000],
    ["hands-on-knees", 700],
  ],
  plays: "looped",
};

const seeingThings: Motion = {
  frames: [
    ["raise-guard", 260],
    ["hold-head", 260],
    ["disoriented", 260],
    ["hold-head", 260],
    ["disoriented", 260],
  ],
  plays: "looped",
};

// No recorded fight says that somebody is injured, so only the gallery in the fight lab shows this.
export const holdingAnInjury: Motion = {
  frames: [
    ["raise-guard", 350],
    ["hold-ribs", 350],
    ["hurt-ribs", 350],
    ["hold-ribs", 350],
  ],
  plays: "looped",
};

const millisecondsStandingBeforeHit = 60;

export const lowEnergy = 0.3;
const lowStamina = 0.4;
const rampageRoarMilliseconds = 420;

export function chooseFighterFrame(fighterAtTime: FighterAtTime): FighterFrame {
  const { pose, millisecondsInPose, poseMilliseconds } = fighterAtTime;
  const { mood, millisecondsInMood, stamina, energy, distanceInPose } = fighterAtTime;
  const { strike, isGoingBackwards } = fighterAtTime;
  const isQuiet = pose === "standing" || pose in strides;

  if (strike !== null) return chooseStrikeFrame(strike);
  // A blink of standing before the blow shows, so that one hit after another can be told apart.
  if (pose === "taking-hit" && millisecondsInPose < millisecondsStandingBeforeHit) return "guard";
  if (mood === "rampaging" && isQuiet && millisecondsInMood < rampageRoarMilliseconds) {
    return "rampage";
  }
  if (isStride(pose)) {
    return readStrideFrame(strides[pose], distanceInPose, isGoingBackwards);
  }
  if (mood === "hallucinating" && pose === "standing") {
    return readMotionFrame(seeingThings, millisecondsInPose);
  }
  // Nothing else on the screen says how a fighter is doing.
  if (pose === "standing" && mood === "normal") {
    if (energy < lowEnergy) return readMotionFrame(standingTired, millisecondsInPose);
    if (stamina < lowStamina) return readMotionFrame(standingHurt, millisecondsInPose);
  }
  if (pose === "recovering" && stamina < lowStamina) {
    return readMotionFrame(restingHurt, millisecondsInPose);
  }
  if (pose === "recovering" && energy < lowEnergy) {
    return readMotionFrame(wornOut, millisecondsInPose);
  }
  return readMotionFrame(motions[pose], millisecondsInPose, poseMilliseconds);
}

// The fight only knows punches. So that they are not all the same, one in three is an uppercut, which
// follows from when it started.
export function chooseStrikeFrame({ kind, startsAt }: Strike): FighterFrame {
  return kind === "punch" && Math.floor(startsAt / 10) % 3 === 2 ? "uppercut" : kind;
}

export function readMotionFrame(
  { frames, plays }: Motion,
  milliseconds: number,
  availableMilliseconds = Infinity,
): FighterFrame {
  const total = frames.reduce((sum, [, shownFor]) => sum + shownFor, 0);
  const isStretched = plays === "stretched" && Number.isFinite(availableMilliseconds);
  let remaining = isStretched ? (milliseconds / availableMilliseconds) * total : milliseconds;
  if (plays === "looped") remaining %= total;
  for (const [frame, shownFor] of frames) {
    if (remaining < shownFor) return frame;
    remaining -= shownFor;
  }
  return frames[frames.length - 1][0];
}

function isStride(pose: FighterPose): pose is keyof typeof strides {
  return pose in strides;
}

// Backwards, the same steps are shown in the opposite order.
function readStrideFrame(
  { frames, distancePerFrame }: Stride,
  distance: number,
  isGoingBackwards: boolean,
): FighterFrame {
  const index = Math.floor(distance / distancePerFrame) % frames.length;
  return frames[isGoingBackwards ? frames.length - 1 - index : index];
}

// Every frame that shows a fighter doing this, without what tiredness or injuries change.
export function listFramesOfPose(pose: FighterPose): FighterFrame[] {
  const frames = isStride(pose)
    ? strides[pose].frames
    : motions[pose].frames.map(([frame]) => frame);
  return [...new Set(frames)];
}
