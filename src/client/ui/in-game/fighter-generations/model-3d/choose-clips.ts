import {
  lowEnergy,
  lowStamina,
  type FighterAtTime,
  type Strike,
} from "../../fight-arena/read-fight-at";
import type { FighterPose } from "@/shared-types/game/fight-recording";
import type { ModelClip } from "./fighter-model";

// Which of the model's animations show a fighter at one moment, and how far into each. It only follows
// from the recording and the time.

// The animations asked for. Each version of the model has them at its own length, except those a retired
// one was made without.
export const clipNames = [
  "guard",
  "stand",
  "walk",
  "hurt-walk",
  "run",
  "back-away",
  "punch",
  "kick",
  "cover-up",
  "block",
  "dodge",
  "take-hit",
  "knocked-out",
  "victory",
  "rest",
  "exhausted",
  "hurt",
  "feel-sick",
  "be-sick",
  "hallucinate",
  "flinch",
] as const;
type ClipName = (typeof clipNames)[number];
// What a model made without an animation shows in its place.
export const standInClips = { "hurt-walk": "walk", "feel-sick": "guard" } as const;
type LaterClipName = keyof typeof standInClips;
export type ClipLengths = Record<Exclude<ClipName, LaterClipName>, { seconds: number }> &
  Partial<Record<LaterClipName, { seconds: number }>>;

const windUpSeconds = { punch: 0.14, kick: 0.28 };
const contactSeconds = { punch: 0.28, kick: 0.62 };

// From here to its end, the defending stance repeats for as long as it is held.
const coveredUpSeconds = 0.4;

// From here to its end, the celebration repeats. Retired fighters' celebrations are shorter, and hold still.
const celebratingSeconds = 1.4;

// How long a winner takes to turn from the fight to the camera.
const turningToCameraMilliseconds = 300;

// Where in taking a hit somebody hangs their head, about to pull themselves together.
const slumpedSeconds = 0.6;

// Arena units covered by one walk or run cycle. Walking and running match what the feet cover, so that they do not slide.
const strideLengths = { walking: 79, running: 79, "backing-away": 40 };
const limpingStrideLength = 53;

const fadeMilliseconds = 90;
// Bending over to get their breath back, and straightening up again.
const bendMilliseconds = 260;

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
  | "poseMilliseconds"
  | "isHurtInFight"
> & {
  fighter: Pick<FighterAtTime["fighter"], "wasAssaulted" | "wasHurtInTraining" | "isOvertrained">;
};

export function chooseClips(fighterAtTime: ShownMoment, lengths: ClipLengths): ModelClip[] {
  const clip = chooseClip(fighterAtTime, lengths);
  const { millisecondsInPose, previousPose, strike, pose } = fighterAtTime;
  const share = millisecondsInPose / chooseFadeMilliseconds(pose, previousPose);
  if (share >= 1 || strike !== null || previousPose === pose) return [{ ...clip, weight: 1 }];
  const before = chooseClip(
    {
      ...fighterAtTime,
      pose: previousPose,
      // A blow that dazes somebody does so while they still hang their head.
      millisecondsInPose: pose === "stunned" ? slumpedSeconds * 1000 : 1000,
      poseMilliseconds: 1000,
    },
    lengths,
  );
  if (before.name === clip.name) return [{ ...clip, weight: 1 }];
  return [
    { ...before, weight: 1 - share },
    { ...clip, weight: share },
  ];
}

export function chooseTurnToCamera({
  pose,
  millisecondsInPose,
}: Pick<ShownMoment, "pose" | "millisecondsInPose">): number {
  if (pose !== "victorious") return 0;
  return Math.min(1, millisecondsInPose / turningToCameraMilliseconds);
}

// Only somebody with nothing urgent to do straightens up slowly.
function chooseFadeMilliseconds(pose: FighterPose, previousPose: FighterPose): number {
  if (pose === "recovering") return bendMilliseconds;
  const isUnhurried = pose === "standing" || pose === "walking";
  return previousPose === "recovering" && isUnhurried ? bendMilliseconds : fadeMilliseconds;
}

function chooseClip(fighterAtTime: ShownMoment, lengths: ClipLengths): Omit<ModelClip, "weight"> {
  const { pose, mood, strike, stamina, energy, distanceInPose } = fighterAtTime;
  const { millisecondsInPose, poseMilliseconds, fighter, isHurtInFight } = fighterAtTime;
  const isInjured = isHurtInFight || fighter.wasAssaulted || fighter.wasHurtInTraining;
  const isHurt = isInjured || stamina < lowStamina;
  const isSpent = fighter.isOvertrained || energy < lowEnergy;

  function has(name: ClipName): ClipName {
    if (name in lengths || !(name in standInClips)) return name;
    return standInClips[name as LaterClipName]; // `in` has just checked it is one of them.
  }
  function secondsOf(name: ClipName): number {
    // Only ever asked of a name the model has: see `has`.
    return lengths[name]!.seconds;
  }
  function loop(name: ClipName) {
    return { name, seconds: (millisecondsInPose / 1000) % secondsOf(name) };
  }
  function once(name: ClipName, start = 0) {
    return { name, seconds: Math.min(start + millisecondsInPose / 1000, secondsOf(name)) };
  }
  function onceThenRepeatFrom(name: ClipName, start: number) {
    const seconds = millisecondsInPose / 1000;
    if (seconds < start) return { name, seconds };
    return { name, seconds: start + ((seconds - start) % (secondsOf(name) - start)) };
  }
  // Shares the clip out over the time the pose really lasts.
  function stretched(name: ClipName, seconds = secondsOf(name)) {
    if (!Number.isFinite(poseMilliseconds)) return once(name);
    return { name, seconds: Math.min(1, millisecondsInPose / poseMilliseconds) * seconds };
  }
  function stride(name: ClipName, length: number) {
    return { name, seconds: ((distanceInPose / length) % 1) * secondsOf(name) };
  }

  if (strike !== null) return chooseStrikeClip(strike, lengths);
  switch (pose) {
    case "walking": {
      // As when standing, pain shows unless something else has taken them over.
      const isLimping = mood === "normal" && (isInjured || (isHurt && !isSpent));
      if (isLimping && has("hurt-walk") === "hurt-walk") {
        return stride("hurt-walk", limpingStrideLength);
      }
      return stride("walk", strideLengths.walking);
    }
    case "running":
      return stride("run", strideLengths.running);
    case "backing-away":
      return stride("back-away", strideLengths["backing-away"]);
    case "standing":
      // An injury shows whatever else is the matter.
      if (mood === "normal" && isInjured) return loop("hurt");
      if (mood === "normal" && isSpent) return loop("exhausted");
      if (mood === "normal" && isHurt) return loop("hurt");
      return loop("guard");
    case "punch-wind-up":
      return stretched("punch", windUpSeconds.punch);
    case "kick-wind-up":
      return stretched("kick", windUpSeconds.kick);
    case "punching":
    case "kicking":
      return once("guard");
    case "defending":
      return onceThenRepeatFrom("cover-up", coveredUpSeconds);
    case "blocking":
      return stretched("block");
    case "dodging":
      return stretched("dodge");
    case "taking-hit":
      // At its own speed, because a blow should not land slower on a slower fighter. After being dazed
      // there is no new blow, only the recovery from the last one.
      return once("take-hit", fighterAtTime.previousPose === "stunned" ? slumpedSeconds : 0);
    case "stunned":
      return loop("hallucinate");
    case "roaring":
      // A rampage shows as the red glow around them, with nothing acted out.
      return loop("guard");
    case "flinching":
      return stretched("flinch");
    case "recovering":
      if (isInjured) return loop("hurt");
      if (isSpent) return loop("exhausted");
      return loop(isHurt ? "hurt" : "rest");
    case "feeling-sick":
      return once(has("feel-sick"));
    case "being-sick":
      return once("be-sick");
    case "knocked-out":
      return once("knocked-out");
    case "victorious":
      if (secondsOf("victory") <= celebratingSeconds) return once("victory");
      return onceThenRepeatFrom("victory", celebratingSeconds);
  }
}

// The wind-up has been shown, so this goes on from there, meeting at the moment the fight says it did.
function chooseStrikeClip(strike: Strike, lengths: ClipLengths): Omit<ModelClip, "weight"> {
  const { kind: name, milliseconds, arrivesAfter, lasts } = strike;
  const contact = contactSeconds[name];
  if (milliseconds < arrivesAfter) {
    const windUp = windUpSeconds[name];
    return { name, seconds: windUp + (milliseconds / arrivesAfter) * (contact - windUp) };
  }
  const back = Math.min(1, (milliseconds - arrivesAfter) / (lasts - arrivesAfter));
  return { name, seconds: contact + back * (lengths[name].seconds - contact) };
}
