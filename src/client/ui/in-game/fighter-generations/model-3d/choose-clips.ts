import {
  lowEnergy,
  lowStamina,
  rampageRoarMilliseconds,
  type FighterAtTime,
  type Strike,
} from "../../fight-arena/read-fight-at";
import type { ModelClip } from "./fighter-model";

// Which of the model's animations show a fighter at one moment, and how far into each. It only follows
// from the recording and the time.

// Seconds, as fighter-manifest.json lists them.
const clipSeconds = {
  guard: 1.4,
  stand: 2.4,
  walk: 1.1,
  run: 0.68,
  "back-away": 0.8,
  punch: 0.6,
  uppercut: 0.6,
  kick: 0.9,
  "cover-up": 0.6,
  block: 1,
  dodge: 1,
  "take-hit": 1.3,
  "knocked-out": 1.4,
  victory: 1.2,
  rest: 2,
  exhausted: 2.6,
  hurt: 2.2,
  "be-sick": 2,
  hallucinate: 2.4,
  "rampage-roar": 0.4,
  flinch: 0.7,
};
type ClipName = keyof typeof clipSeconds;

const windUpSeconds = { punch: 0.14, uppercut: 0.14, kick: 0.28 };
const contactSeconds = { punch: 0.28, uppercut: 0.28, kick: 0.62 };

// Arena units covered by one walk or run cycle.
const strideLengths = { walking: 48, running: 56, "backing-away": 40 };

const fadeMilliseconds = 90;

// What the animations follow from.
export type ShownMoment = Pick<
  FighterAtTime,
  | "pose"
  | "previousPose"
  | "mood"
  | "strike"
  | "stamina"
  | "energy"
  | "distanceInPose"
  | "millisecondsInPose"
  | "millisecondsInMood"
  | "poseMilliseconds"
>;

export function chooseClips(fighterAtTime: ShownMoment): ModelClip[] {
  const clip = chooseClip(fighterAtTime);
  const { millisecondsInPose, previousPose, strike, pose } = fighterAtTime;
  const share = millisecondsInPose / fadeMilliseconds;
  if (share >= 1 || strike !== null || previousPose === pose) return [{ ...clip, weight: 1 }];
  const before = chooseClip({
    ...fighterAtTime,
    pose: previousPose,
    millisecondsInPose: 1000,
    poseMilliseconds: 1000,
  });
  if (before.name === clip.name) return [{ ...clip, weight: 1 }];
  return [
    { ...before, weight: 1 - share },
    { ...clip, weight: share },
  ];
}

function chooseClip(fighterAtTime: ShownMoment): Omit<ModelClip, "weight"> {
  const { pose, mood, strike, stamina, energy, distanceInPose } = fighterAtTime;
  const { millisecondsInPose, millisecondsInMood, poseMilliseconds } = fighterAtTime;
  const isQuiet = pose === "standing" || pose in strideLengths;

  function loop(name: ClipName) {
    return { name, seconds: (millisecondsInPose / 1000) % clipSeconds[name] };
  }
  function once(name: ClipName) {
    return { name, seconds: Math.min(millisecondsInPose / 1000, clipSeconds[name]) };
  }
  // Shares the clip out over the time the pose really lasts.
  function stretched(name: ClipName, seconds = clipSeconds[name]) {
    if (!Number.isFinite(poseMilliseconds)) return once(name);
    return { name, seconds: Math.min(1, millisecondsInPose / poseMilliseconds) * seconds };
  }
  function stride(name: ClipName, length: number) {
    return { name, seconds: ((distanceInPose / length) % 1) * clipSeconds[name] };
  }

  if (strike !== null) return chooseStrikeClip(strike);
  if (mood === "rampaging" && isQuiet && millisecondsInMood < rampageRoarMilliseconds) {
    return { name: "rampage-roar", seconds: millisecondsInMood / 1000 };
  }
  switch (pose) {
    case "walking":
      return stride("walk", strideLengths.walking);
    case "running":
      return stride("run", strideLengths.running);
    case "backing-away":
      return stride("back-away", strideLengths["backing-away"]);
    case "standing":
      if (mood === "hallucinating") return loop("hallucinate");
      if (mood === "normal" && energy < lowEnergy) return loop("exhausted");
      if (mood === "normal" && stamina < lowStamina) return loop("hurt");
      return loop("guard");
    case "punch-wind-up":
      return stretched("punch", windUpSeconds.punch);
    case "kick-wind-up":
      return stretched("kick", windUpSeconds.kick);
    case "punching":
    case "kicking":
      return once("guard");
    case "defending":
      return once("cover-up");
    case "blocking":
      return stretched("block");
    case "dodging":
      return stretched("dodge");
    case "taking-hit":
      return stretched("take-hit");
    case "stunned":
      return loop("hallucinate");
    case "flinching":
      return stretched("flinch");
    case "recovering":
      if (stamina < lowStamina) return loop("hurt");
      return loop(energy < lowEnergy ? "exhausted" : "rest");
    case "being-sick":
      return loop("be-sick");
    case "knocked-out":
      return once("knocked-out");
    case "victorious":
      return once("victory");
  }
}

// The wind-up has been shown, so this goes on from there, meeting at the moment the fight says it did.
function chooseStrikeClip(strike: Strike): Omit<ModelClip, "weight"> {
  const { move: name, milliseconds, arrivesAfter, lasts } = strike;
  const contact = contactSeconds[name];
  if (milliseconds < arrivesAfter) {
    const windUp = windUpSeconds[name];
    return { name, seconds: windUp + (milliseconds / arrivesAfter) * (contact - windUp) };
  }
  const back = Math.min(1, (milliseconds - arrivesAfter) / (lasts - arrivesAfter));
  return { name, seconds: contact + back * (clipSeconds[name] - contact) };
}
