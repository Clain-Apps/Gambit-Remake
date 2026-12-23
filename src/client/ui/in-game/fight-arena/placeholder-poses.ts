import type { FighterPose } from "@/shared-types/game/fight-recording";

// Where the joints of a placeholder fighter are in each pose, measured from the middle of the feet.
// The figure faces right, and y grows upwards. Real artwork replaces this file and
// placeholder-fighter.tsx, and nothing else.
type Joint = readonly [x: number, y: number];

export type Joints = {
  head: Joint;
  neck: Joint;
  hip: Joint;
  frontElbow: Joint;
  frontHand: Joint;
  backElbow: Joint;
  backHand: Joint;
  frontKnee: Joint;
  frontFoot: Joint;
  backKnee: Joint;
  backFoot: Joint;
};

const standing: Joints = {
  head: [1, 80],
  neck: [0, 67],
  hip: [0, 40],
  frontElbow: [9, 52],
  frontHand: [17, 60],
  backElbow: [-6, 51],
  backHand: [7, 57],
  frontKnee: [7, 21],
  frontFoot: [9, 0],
  backKnee: [-6, 21],
  backFoot: [-10, 0],
};

const guarding: Joints = {
  ...standing,
  head: [-2, 74],
  neck: [-2, 62],
  hip: [-4, 36],
  frontElbow: [9, 53],
  frontHand: [10, 74],
  backElbow: [3, 51],
  backHand: [5, 72],
  frontKnee: [9, 20],
  backKnee: [-10, 19],
  backFoot: [-14, 0],
};

const joints: Record<FighterPose, Joints> = {
  standing,
  walking: standing,
  running: { ...standing, head: [9, 77], neck: [6, 65], frontHand: [18, 54], backHand: [-10, 44] },
  "backing-away": guarding,
  "punch-wind-up": {
    ...standing,
    head: [-3, 78],
    neck: [-4, 66],
    backElbow: [-17, 58],
    backHand: [-10, 65],
  },
  punching: {
    ...standing,
    head: [7, 77],
    neck: [6, 65],
    backElbow: [20, 65],
    backHand: [35, 66],
    frontElbow: [6, 50],
    frontHand: [13, 62],
    frontKnee: [12, 21],
    frontFoot: [15, 0],
  },
  "kick-wind-up": {
    ...standing,
    head: [-6, 78],
    neck: [-5, 66],
    frontKnee: [13, 42],
    frontFoot: [6, 24],
  },
  kicking: {
    ...standing,
    head: [-15, 74],
    neck: [-11, 63],
    hip: [-3, 42],
    frontElbow: [-4, 52],
    frontHand: [5, 60],
    backElbow: [-22, 52],
    backHand: [-26, 40],
    frontKnee: [16, 50],
    frontFoot: [36, 62],
    backKnee: [-4, 21],
    backFoot: [-6, 0],
  },
  "off-balance": {
    ...standing,
    head: [13, 72],
    neck: [9, 61],
    hip: [0, 38],
    frontElbow: [19, 47],
    frontHand: [25, 34],
    backElbow: [1, 46],
    backHand: [8, 32],
    frontKnee: [12, 20],
    frontFoot: [15, 0],
  },
  defending: guarding,
  blocking: { ...guarding, frontHand: [14, 72], backHand: [13, 62], frontElbow: [13, 49] },
  dodging: {
    ...standing,
    head: [-17, 60],
    neck: [-13, 51],
    hip: [-5, 30],
    frontElbow: [-1, 42],
    frontHand: [5, 53],
    backElbow: [-20, 38],
    backHand: [-10, 47],
    frontKnee: [10, 21],
    backKnee: [-15, 15],
    backFoot: [-15, 0],
  },
  "taking-hit": {
    ...standing,
    head: [-19, 73],
    neck: [-12, 63],
    hip: [-2, 38],
    frontElbow: [3, 55],
    frontHand: [15, 48],
    backElbow: [-22, 52],
    backHand: [-28, 40],
  },
  recovering: {
    ...standing,
    head: [15, 54],
    neck: [9, 47],
    hip: [-6, 33],
    frontElbow: [12, 33],
    frontHand: [10, 20],
    backElbow: [2, 32],
    backHand: [-6, 20],
    frontKnee: [10, 20],
    backKnee: [-8, 19],
  },
  "being-sick": {
    ...standing,
    head: [22, 47],
    neck: [14, 47],
    hip: [-6, 36],
    frontElbow: [12, 33],
    frontHand: [3, 38],
    backElbow: [8, 31],
    backHand: [0, 36],
  },
  flinching: {
    ...standing,
    head: [6, 66],
    neck: [3, 57],
    hip: [-3, 35],
    frontElbow: [12, 42],
    frontHand: [0, 44],
    backElbow: [-9, 42],
    backHand: [1, 41],
  },
  "knocked-out": {
    head: [-40, 8],
    neck: [-28, 7],
    hip: [0, 6],
    frontElbow: [-20, 3],
    frontHand: [-8, 2],
    backElbow: [-36, 16],
    backHand: [-46, 5],
    frontKnee: [18, 12],
    frontFoot: [36, 3],
    backKnee: [18, 5],
    backFoot: [38, 1],
  },
  victorious: {
    ...standing,
    frontElbow: [16, 76],
    frontHand: [15, 98],
    backElbow: [-16, 76],
    backHand: [-15, 98],
  },
};

const strides: Partial<Record<FighterPose, number>> = {
  walking: 13,
  running: 20,
  "backing-away": 9,
};

const millisecondsToChangePose = 90;

// Blends out of the previous pose, and swings the legs of somebody who is on the move.
export function readJoints(
  pose: FighterPose,
  previousPose: FighterPose,
  millisecondsInPose: number,
): Joints {
  const share = Math.min(1, millisecondsInPose / millisecondsToChangePose);
  const from = joints[previousPose];
  const to = swingLegs(pose, millisecondsInPose);
  function blendJoint(name: keyof Joints): Joint {
    const [fromX, fromY] = from[name];
    const [toX, toY] = to[name];
    return [fromX + (toX - fromX) * share, fromY + (toY - fromY) * share];
  }

  return {
    head: blendJoint("head"),
    neck: blendJoint("neck"),
    hip: blendJoint("hip"),
    frontElbow: blendJoint("frontElbow"),
    frontHand: blendJoint("frontHand"),
    backElbow: blendJoint("backElbow"),
    backHand: blendJoint("backHand"),
    frontKnee: blendJoint("frontKnee"),
    frontFoot: blendJoint("frontFoot"),
    backKnee: blendJoint("backKnee"),
    backFoot: blendJoint("backFoot"),
  };
}

function swingLegs(pose: FighterPose, milliseconds: number): Joints {
  const stride = strides[pose];
  if (stride === undefined) return joints[pose];
  const swing = Math.sin(milliseconds / (pose === "running" ? 70 : 110));
  const lift = Math.cos(milliseconds / (pose === "running" ? 70 : 110)) * 5;
  return {
    ...joints[pose],
    frontKnee: [swing * stride * 0.7 + 3, 21 + Math.max(0, lift)],
    frontFoot: [swing * stride, Math.max(0, lift)],
    backKnee: [-swing * stride * 0.7 + 1, 21 + Math.max(0, -lift)],
    backFoot: [-swing * stride, Math.max(0, -lift)],
  };
}
