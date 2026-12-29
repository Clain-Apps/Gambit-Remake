import type { ShownMoment } from "@/client/ui/in-game/fighter-generations/model-3d/choose-clips";
import type { Strike } from "@/client/ui/in-game/fight-arena/read-fight-at";

// What the 3D fighter can be seen doing, each as moments of a fight, repeated with a pause between.

export type ModelAction = {
  name: string;
  // Goes on for as long as the fight wants, or happens once.
  isContinuous: boolean;
  playsMilliseconds: number;
  momentAt(milliseconds: number): Partial<ShownMoment>;
};

export const pauseMilliseconds = 2000;
export const continuousMilliseconds = 3000;

// Typical lengths in a fight. The fight's own rules set the real ones, which vary with the fighter.
const punch = { windUp: 140, arrivesAfter: 140, lasts: 560 };
const kick = { windUp: 280, arrivesAfter: 330, lasts: 860 };

// Arena units a second, for an ordinary fighter.
const speeds = { walking: 63, running: 87, "backing-away": 44 };

export const modelActions: ModelAction[] = [
  continuous("Idle", () => ({ pose: "standing" })),
  travelling("Walking", "walking"),
  continuous("Hurt walking", (milliseconds) => ({
    pose: "walking",
    stamina: 0.2,
    distanceInPose: (speeds["backing-away"] * milliseconds) / 1000,
  })),
  travelling("Running", "running"),
  travelling("Defensive retreat", "backing-away"),
  strike("Punch", "punch", punch),
  strike("Kick", "kick", kick),
  continuous("Defending", () => ({ pose: "defending" })),
  once("Block", "blocking", 1000),
  once("Dodge", "dodging", 1000),
  continuous("Recovering", () => ({ pose: "recovering" })),
  once("Taking a hit", "taking-hit", 1360),
  continuous("Dazed", () => ({ pose: "stunned" })),
  once("Knocked out", "knocked-out", 1800),
  once("Celebrating", "victorious", 4200),
  once("Flinching retreat", "flinching", 900),
  continuous("Pre-sick", () => ({ pose: "feeling-sick" })),
  continuous("Being sick", () => ({ pose: "being-sick" })),
  continuous("Exhausted", () => ({ pose: "standing", energy: 0.1 })),
  continuous("Hurt", () => ({ pose: "standing", stamina: 0.2 })),
  {
    name: "Rampage roar",
    isContinuous: false,
    playsMilliseconds: 420,
    momentAt: () => ({ pose: "standing", mood: "rampaging" }),
  },
];

// The whole moment at any time since the lab opened: the action, then the pause.
export function readActionMoment(action: ModelAction, milliseconds: number): ShownMoment {
  const { isContinuous, playsMilliseconds, momentAt } = action;
  const time = milliseconds % (playsMilliseconds + pauseMilliseconds);
  // Something that happens once stays as it ended.
  const actionTime = Math.min(time, playsMilliseconds - 1);
  const moment: ShownMoment = {
    pose: "standing",
    previousPose: "standing",
    mood: "normal",
    strike: null,
    stamina: 1,
    energy: 1,
    distanceInPose: 0,
    millisecondsInPose: actionTime,
    millisecondsInMood: actionTime,
    fighter: { wasAssaulted: false, wasHurtInTraining: false, isOvertrained: false },
    poseMilliseconds: playsMilliseconds,
    ...momentAt(actionTime),
  };
  if (!isContinuous || time < playsMilliseconds) return moment;
  // Something that goes on is finished by going back to standing ready, and stays there.
  const settling = Math.min(time - playsMilliseconds, 100);
  return {
    ...moment,
    pose: "standing",
    previousPose: moment.pose,
    stamina: 1,
    energy: 1,
    distanceInPose: 0,
    millisecondsInPose: settling,
    poseMilliseconds: pauseMilliseconds,
  };
}

function continuous(name: string, momentAt: ModelAction["momentAt"]): ModelAction {
  return { name, isContinuous: true, playsMilliseconds: continuousMilliseconds, momentAt };
}

function travelling(name: string, pose: keyof typeof speeds): ModelAction {
  return continuous(name, (milliseconds) => ({
    pose,
    distanceInPose: (speeds[pose] * milliseconds) / 1000,
  }));
}

function once(name: string, pose: ShownMoment["pose"], playsMilliseconds: number): ModelAction {
  return { name, isContinuous: false, playsMilliseconds, momentAt: () => ({ pose }) };
}

// The wind-up and then the blow, as the fight plays them.
function strike(name: string, kind: Strike["kind"], times: typeof punch): ModelAction {
  const { windUp, arrivesAfter, lasts } = times;
  return {
    name,
    isContinuous: false,
    playsMilliseconds: windUp + lasts,
    momentAt(milliseconds) {
      if (milliseconds < windUp) return { pose: `${kind}-wind-up`, poseMilliseconds: windUp };
      const sinceOut = milliseconds - windUp;
      return {
        pose: kind === "punch" ? "punching" : "kicking",
        strike: { kind, startsAt: 0, milliseconds: sinceOut, arrivesAfter, lasts },
      };
    },
  };
}
