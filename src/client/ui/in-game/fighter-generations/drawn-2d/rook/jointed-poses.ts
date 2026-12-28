import type { PaintedFrame } from "../painted-men/painted-frames";

// How a body made of separate limbs shows every frame. The fighter faces right, and all angles are in
// degrees. A limb at 0 hangs straight down, at 90 points forward, at 180 up and at -90 backwards.
type Limb = readonly [upper: number, lower: number];

export type JointedPose = {
  // How far the chest and head lean, forward above zero.
  lean: number;
  // On top of the lean.
  headTilt?: number;
  rearArm: Limb;
  frontArm: Limb;
  rearLeg: Limb;
  frontLeg: Limb;
  // The feet are flat on the floor unless they turn along with the leg.
  loosenedFeet?: "front" | "rear" | "both";
  // The fist or foot that hits, which always ends up equally far forward, however long the limb is.
  strikesWith?: "frontArm" | "frontLeg";
  // Bent so far over that his chest hides that shoulder.
  isRearArmBehind?: true;
  // On his back, and so placed by the middle of his body instead of his feet.
  isFallen?: true;
};

const guardingArms = { rearArm: [8, 168], frontArm: [16, 192] } as const;
const runningArms = { rearArm: [-48, 40], frontArm: [38, 135] } as const;
const steppingFront = { rearLeg: [-22, -30], frontLeg: [30, 12] } as const;
const passingLeg = { rearLeg: [-4, -8], frontLeg: [34, -14] } as const;

export const jointedPoses: Record<PaintedFrame, JointedPose> = {
  "stand-tall": {
    lean: 0,
    rearArm: [-14, -14],
    frontArm: [18, 16],
    rearLeg: [-14, -11],
    frontLeg: [13, 11],
  },
  guard: { lean: 4, ...guardingArms, rearLeg: [-14, -26], frontLeg: [30, 4] },
  "raise-guard": {
    lean: 2,
    rearArm: [16, 166],
    frontArm: [26, 188],
    rearLeg: [-12, -20],
    frontLeg: [24, 6],
  },
  "fighting-stance": { lean: 7, ...guardingArms, rearLeg: [-26, -36], frontLeg: [44, 2] },
  "walk-1": { lean: 3, rearArm: [-24, -4], frontArm: [24, 80], ...steppingFront },
  "walk-2": {
    lean: 2,
    rearArm: [-14, 4],
    frontArm: [16, 76],
    rearLeg: [-2, -34],
    frontLeg: [8, 2],
    loosenedFeet: "rear",
  },
  "walk-3": {
    lean: 3,
    rearArm: [-10, 20],
    frontArm: [30, 92],
    rearLeg: [-28, -34],
    frontLeg: [34, 16],
  },
  "walk-4": {
    lean: 2,
    rearArm: [-14, 4],
    frontArm: [18, 82],
    ...passingLeg,
    loosenedFeet: "front",
  },
  "run-1": {
    lean: 16,
    ...runningArms,
    rearLeg: [-42, -62],
    frontLeg: [58, 34],
    loosenedFeet: "rear",
  },
  "run-2": {
    lean: 14,
    rearArm: [-40, 34],
    frontArm: [30, 130],
    rearLeg: [-8, -16],
    frontLeg: [66, -10],
    loosenedFeet: "front",
  },
  "run-3": {
    lean: 16,
    rearArm: [-56, 30],
    frontArm: [46, 142],
    rearLeg: [-48, -68],
    frontLeg: [62, 46],
    loosenedFeet: "rear",
  },
  "run-4": {
    lean: 14,
    rearArm: [-34, 40],
    frontArm: [26, 124],
    rearLeg: [-14, -24],
    frontLeg: [60, -20],
    loosenedFeet: "front",
  },
  "punch-wind-up": {
    lean: -2,
    rearArm: [-40, 74],
    frontArm: [24, 186],
    rearLeg: [-30, -32],
    frontLeg: [38, 4],
  },
  punch: {
    lean: 12,
    rearArm: [6, 164],
    frontArm: [108, 108],
    rearLeg: [-36, -44],
    frontLeg: [48, 4],
    strikesWith: "frontArm",
  },
  "kick-wind-up": {
    lean: -8,
    ...guardingArms,
    rearLeg: [-6, -8],
    frontLeg: [98, 14],
    loosenedFeet: "front",
  },
  kick: {
    lean: -30,
    rearArm: [-10, 130],
    frontArm: [4, 158],
    rearLeg: [-4, -8],
    frontLeg: [118, 122],
    loosenedFeet: "front",
    strikesWith: "frontLeg",
  },
  "cover-face": {
    lean: 6,
    headTilt: 6,
    rearArm: [30, 174],
    frontArm: [20, 204],
    rearLeg: [-22, -32],
    frontLeg: [38, 2],
  },
  block: {
    lean: -3,
    rearArm: [62, 146],
    frontArm: [30, 204],
    rearLeg: [-24, -34],
    frontLeg: [34, 0],
  },
  "lean-back": {
    lean: -22,
    headTilt: -4,
    rearArm: [6, 146],
    frontArm: [40, 166],
    rearLeg: [-10, -34],
    frontLeg: [38, 2],
  },
  duck: {
    lean: 20,
    headTilt: -10,
    rearArm: [14, 172],
    frontArm: [24, 192],
    rearLeg: [-58, 14],
    frontLeg: [62, -18],
  },
  hit: {
    lean: -24,
    headTilt: -16,
    rearArm: [-52, -20],
    frontArm: [34, 58],
    rearLeg: [-8, -34],
    frontLeg: [30, -4],
  },
  "hands-on-knees": {
    lean: 38,
    headTilt: -12,
    rearArm: [14, -4],
    frontArm: [14, 2],
    rearLeg: [4, -20],
    frontLeg: [34, -8],
    isRearArmBehind: true,
  },
  exhausted: {
    lean: 30,
    headTilt: 6,
    rearArm: [4, 0],
    frontArm: [8, 4],
    rearLeg: [2, -16],
    frontLeg: [26, -6],
    isRearArmBehind: true,
  },
  "hold-mouth": {
    lean: 18,
    headTilt: 6,
    rearArm: [6, 8],
    frontArm: [30, 226],
    rearLeg: [0, -18],
    frontLeg: [26, -4],
    isRearArmBehind: true,
  },
  nauseous: {
    lean: 48,
    headTilt: 4,
    rearArm: [20, 2],
    frontArm: [26, 300],
    rearLeg: [6, -20],
    frontLeg: [36, -10],
    isRearArmBehind: true,
  },
  "hold-head": {
    lean: 6,
    headTilt: 10,
    rearArm: [-118, 128],
    frontArm: [118, 232],
    rearLeg: [-6, -22],
    frontLeg: [26, -2],
  },
  disoriented: {
    lean: -14,
    headTilt: -14,
    rearArm: [-44, -12],
    frontArm: [66, 84],
    rearLeg: [-4, -30],
    frontLeg: [30, -8],
  },
  "hold-ribs": {
    lean: 20,
    headTilt: 6,
    rearArm: [8, 76],
    frontArm: [10, 8],
    rearLeg: [0, -20],
    frontLeg: [30, -6],
  },
  "hurt-ribs": {
    lean: 28,
    headTilt: 8,
    rearArm: [6, 80],
    frontArm: [22, -74],
    rearLeg: [4, -24],
    frontLeg: [40, -10],
  },
  rampage: {
    lean: -4,
    headTilt: -8,
    rearArm: [-62, -2],
    frontArm: [66, 24],
    rearLeg: [-38, -36],
    frontLeg: [44, 10],
  },
  "fall-to-knees": {
    lean: -12,
    headTilt: -12,
    rearArm: [-10, 6],
    frontArm: [18, 6],
    rearLeg: [4, -88],
    frontLeg: [22, -80],
    loosenedFeet: "both",
  },
  "fall-back": {
    lean: -58,
    headTilt: -8,
    rearArm: [-10, 20],
    frontArm: [60, 92],
    rearLeg: [46, 40],
    frontLeg: [66, 60],
    loosenedFeet: "both",
    isFallen: true,
  },
  "lying-down": {
    lean: -90,
    rearArm: [62, 84],
    frontArm: [118, 96],
    rearLeg: [80, 88],
    frontLeg: [100, 92],
    loosenedFeet: "both",
    isFallen: true,
  },
  "cheer-one-arm": {
    lean: -4,
    headTilt: -4,
    rearArm: [-40, 60],
    frontArm: [150, 182],
    rearLeg: [-22, -20],
    frontLeg: [22, 12],
  },
  "cheer-both-arms": {
    lean: -2,
    headTilt: -4,
    rearArm: [-146, -184],
    frontArm: [146, 184],
    rearLeg: [-22, -20],
    frontLeg: [24, 14],
  },
};
