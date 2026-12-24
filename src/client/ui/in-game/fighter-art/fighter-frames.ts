// Every painted picture of a fighter's body, named after what it shows. They all face right.
export const fighterFrames = [
  "stand-tall",
  "guard",
  "raise-guard",
  "fighting-stance",
  "walk-1",
  "walk-2",
  "walk-3",
  "walk-4",
  "run-1",
  "run-2",
  "run-3",
  "run-4",
  "punch-wind-up",
  "punch",
  "kick-wind-up",
  "kick",
  "cover-face",
  "block",
  "lean-back",
  "duck",
  "hit",
  "hands-on-knees",
  "exhausted",
  "hold-mouth",
  "nauseous",
  "hold-head",
  "disoriented",
  "hold-ribs",
  "hurt-ribs",
  "rampage",
  "fall-to-knees",
  "fall-back",
  "lying-down",
  "cheer-one-arm",
  "cheer-both-arms",
] as const;

export type FighterFrame = (typeof fighterFrames)[number];

type PictureSize = { width: number; height: number };

// In shares of the fighter's standing height.
export type FrameSize = PictureSize & { stepForward: number };

// The pictures were painted in groups, each at its own scale. A frame's height is compared with the
// upright frame of its own group.
const uprightFrames: Partial<Record<FighterFrame, FighterFrame>> = {
  "cover-face": "fighting-stance",
  "lean-back": "fighting-stance",
  duck: "fighting-stance",
  hit: "fighting-stance",
  "fall-to-knees": "fighting-stance",
  "fall-back": "fighting-stance",
  "walk-2": "walk-1",
  "walk-3": "walk-1",
  "walk-4": "walk-1",
  "run-1": "walk-1",
  "run-2": "walk-1",
  "run-3": "walk-1",
  "run-4": "walk-1",
  "hands-on-knees": "raise-guard",
  "hold-head": "raise-guard",
  "hold-mouth": "raise-guard",
  "hold-ribs": "raise-guard",
  punch: "punch-wind-up",
  block: "punch-wind-up",
  exhausted: "disoriented",
  nauseous: "disoriented",
  "hurt-ribs": "disoriented",
};

// How tall to draw the upright frame of a group whose people were painted with bigger heads and limbs,
// as a share of a standing fighter. Drawn at full height, a fighter would grow whenever he used one.
const uprightHeights: Partial<Record<FighterFrame, number>> = {
  guard: 0.93,
  "punch-wind-up": 0.93,
  disoriented: 0.85,
};

// Frames without a fair one to compare with, such as raised arms, as shares of a standing fighter.
const fixedHeights: Partial<Record<FighterFrame, number>> = {
  "cheer-one-arm": 1.11,
  "cheer-both-arms": 1.11,
  "kick-wind-up": 0.94,
  kick: 0.94,
  rampage: 0.75,
};

const lengthLyingDown = 1.06;

// How far the middle of a picture is in front of the fighter's feet, as a share of their height. An
// arm or a leg that sticks out would otherwise push the feet away from where they stand. Attacks stay a
// little further back than that, or a kick would go straight through somebody within reach.
const stepsForward: Partial<Record<FighterFrame, number>> = {
  "lean-back": -0.075,
  hit: -0.055,
  "fall-back": -0.09,
  punch: 0.08,
  kick: 0.08,
  "kick-wind-up": 0.03,
  rampage: 0.08,
};

// How big to draw a frame and where, in shares of the fighter's standing height.
export function measureFrame(
  frame: FighterFrame,
  readSize: (frame: FighterFrame) => PictureSize,
): FrameSize {
  const size = readSize(frame);
  const uprightFrame = uprightFrames[frame] ?? frame;
  const height =
    frame === "lying-down"
      ? (lengthLyingDown * size.height) / size.width
      : (fixedHeights[frame] ??
        ((uprightHeights[uprightFrame] ?? 1) * size.height) / readSize(uprightFrame).height);
  return {
    height,
    width: (height * size.width) / size.height,
    stepForward: stepsForward[frame] ?? 0,
  };
}
