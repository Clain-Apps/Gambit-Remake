import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import type { FighterPose } from "@/shared-types/game/fight-recording";
import type { FighterPortrait } from "@/shared-types/game/portrait";
import type { FighterAtTime } from "./read-fight-at";

// Picks the painted frame for a fighter at one moment. It only follows from the recording and the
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
  "backing-away": { frames: walkFrames.toReversed(), distancePerFrame: 10 },
} satisfies Partial<Record<FighterPose, Stride>>;

const motions: Record<Exclude<FighterPose, keyof typeof strides>, Motion> = {
  standing: {
    frames: [
      ["guard", 480],
      ["punch-wind-up", 480],
      ["guard", 960],
    ],
    plays: "looped",
  },
  "punch-wind-up": { frames: [["punch-wind-up", 100]], plays: "once" },
  // An attack lands while the arm or leg is out. It only comes back if there is time left.
  punching: {
    frames: [
      ["punch", 240],
      ["punch-wind-up", 110],
      ["guard", 100],
    ],
    plays: "once",
  },
  "kick-wind-up": { frames: [["kick-wind-up", 100]], plays: "once" },
  kicking: {
    frames: [
      ["kick", 380],
      ["kick-wind-up", 130],
      ["guard", 100],
    ],
    plays: "once",
  },
  "off-balance": {
    frames: [
      ["lean-back", 525],
      ["fighting-stance", 175],
    ],
    plays: "stretched",
  },
  defending: {
    frames: [
      ["fighting-stance", 100],
      ["cover-face", 100],
    ],
    plays: "once",
  },
  blocking: {
    frames: [
      ["block", 560],
      ["guard", 140],
    ],
    plays: "stretched",
  },
  dodging: {
    frames: [
      ["lean-back", 280],
      ["duck", 245],
      ["fighting-stance", 175],
    ],
    plays: "stretched",
  },
  "taking-hit": {
    frames: [
      ["hit", 420],
      ["lean-back", 280],
    ],
    plays: "stretched",
  },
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
      ["hit", 175],
      ["fall-to-knees", 175],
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

// Men who strike in an instant: they stay in their guard until the blow arrives, hold it at full
// stretch, and are back in their guard at once, with nothing in between.
const instantStrikers: readonly FighterPortrait[] = ["fighter-ash"];

const instantMotions: Partial<Record<FighterPose, Motion>> = {
  standing: { frames: [["guard", 100]], plays: "once" },
  "taking-hit": {
    frames: [
      ["hit", 240],
      ["lean-back", 140],
      ["guard", 100],
    ],
    plays: "once",
  },
  "knocked-out": {
    frames: [
      ["hit", 145],
      ["fall-to-knees", 83],
      ["fall-back", 87],
      ["lying-down", 100],
    ],
    plays: "once",
  },
};

// As long as everybody else holds theirs, so that the blow can be seen.
const instantPunchMilliseconds = 240;
const instantKickMilliseconds = 380;

const lowEnergy = 0.3;
const lowStamina = 0.4;
const rampageRoarMilliseconds = 420;
const followThroughMilliseconds = 120;

export function chooseFighterFrame(
  fighterAtTime: FighterAtTime,
  // Null for a plain figure.
  portrait: FighterPortrait | null = null,
): FighterFrame {
  const { pose, previousPose, millisecondsInPose, poseMilliseconds } = fighterAtTime;
  const { mood, millisecondsInMood, stamina, energy, distanceInPose } = fighterAtTime;
  const isQuiet = pose === "standing" || pose in strides;

  if (mood === "rampaging" && isQuiet && millisecondsInMood < rampageRoarMilliseconds) {
    return "rampage";
  }
  if (isStride(pose)) return readStrideFrame(strides[pose], distanceInPose);
  if (mood === "hallucinating" && pose === "standing") {
    return readMotionFrame(seeingThings, millisecondsInPose);
  }
  // Nothing else on the screen says how a fighter is doing.
  if (pose === "standing" && mood === "normal") {
    if (stamina < lowStamina) return readMotionFrame(standingHurt, millisecondsInPose);
    if (energy < lowEnergy) return readMotionFrame(standingTired, millisecondsInPose);
  }
  if (pose === "recovering" && stamina < lowStamina) {
    return readMotionFrame(restingHurt, millisecondsInPose);
  }
  if (pose === "recovering" && energy < lowEnergy) {
    return readMotionFrame(wornOut, millisecondsInPose);
  }
  if (strikesInstantly(portrait)) {
    const instantFrame = chooseInstantFrame(fighterAtTime);
    if (instantFrame !== null) return instantFrame;
  }
  // An attack that was stopped or missed ends the moment it arrives, so it is held a little longer.
  if (pose === "off-balance" && millisecondsInPose < followThroughMilliseconds) {
    if (previousPose === "punching") return "punch";
    if (previousPose === "kicking") return "kick";
  }
  return readMotionFrame(motions[pose], millisecondsInPose, poseMilliseconds);
}

export function strikesInstantly(portrait: FighterPortrait | null): boolean {
  return portrait !== null && instantStrikers.includes(portrait);
}

// Null for the poses that look the same as everybody else's.
function chooseInstantFrame(fighterAtTime: FighterAtTime): FighterFrame | null {
  const { pose, previousPose, millisecondsInPose } = fighterAtTime;
  const { millisecondsSinceAttack, millisecondsSinceHit } = fighterAtTime;
  switch (pose) {
    case "punch-wind-up":
    case "kick-wind-up":
      return "guard";
    case "punching":
    case "kicking": {
      // The pose starts before the blow arrives, and goes on after it has landed.
      const hasArrived = millisecondsSinceAttack <= millisecondsInPose;
      return hasArrived ? readInstantStrike(pose, millisecondsSinceAttack) : "guard";
    }
    case "off-balance":
      // A blow that was stopped or missed arrives as this pose starts.
      return readInstantStrike(previousPose, millisecondsInPose);
    default: {
      const motion = instantMotions[pose];
      // Another hit starts the reaction again, though the pose stays the same.
      const isReaction = pose === "taking-hit";
      const milliseconds = isReaction
        ? Math.min(millisecondsInPose, millisecondsSinceHit)
        : millisecondsInPose;
      return motion === undefined ? null : readMotionFrame(motion, milliseconds);
    }
  }
}

function readInstantStrike(pose: FighterPose, millisecondsSinceArrival: number): FighterFrame {
  if (pose === "punching" && millisecondsSinceArrival < instantPunchMilliseconds) return "punch";
  if (pose === "kicking" && millisecondsSinceArrival < instantKickMilliseconds) return "kick";
  return "guard";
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

function readStrideFrame({ frames, distancePerFrame }: Stride, distance: number): FighterFrame {
  return frames[Math.floor(distance / distancePerFrame) % frames.length];
}
