// Size and tone, from 0 to 4.
export type Physique = { size: number; tone: number };

// Where the 25 bodies bend, measured on the pictures in their own pixels: across from the middle of the
// neck, and down from the top of the picture. Only the side on the right is listed, because both sides
// mirror each other. The bodies of one size differ mostly in their belly, so the last three tones share
// their joints.
export type Point = readonly [across: number, down: number];

export type BodyJoints = {
  shoulder: Point;
  elbow: Point;
  wrist: Point;
  hip: Point;
  knee: Point;
  ankle: Point;
  // Where the legs part.
  crotch: number;
  // From the wrist to the end of the fist.
  handLength: number;
  // The line between the arm and the rest of the body, from the armpit down.
  besideArm: Point[];
  // How far the body still belongs to a joint around it, so that nothing opens up when it bends.
  shoulderRadius: number;
  elbowRadius: number;
  hipRadius: number;
  kneeRadius: number;
};

type JointsByTone = [soft: BodyJoints, average: BodyJoints, toned: BodyJoints];

const slight: BodyJoints = {
  shoulder: [18, 26],
  elbow: [27, 66],
  wrist: [38, 101],
  hip: [11, 117],
  knee: [21, 162],
  ankle: [28, 210],
  crotch: 124,
  handLength: 30,
  besideArm: [
    [17, 37],
    [19, 60],
    [23, 90],
    [28, 130],
  ],
  shoulderRadius: 9,
  elbowRadius: 5,
  hipRadius: 12,
  kneeRadius: 7,
};

const slim: BodyJoints = {
  shoulder: [28, 28],
  elbow: [38, 67],
  wrist: [48, 101],
  hip: [15, 119],
  knee: [25, 163],
  ankle: [32, 212],
  crotch: 128,
  handLength: 33,
  besideArm: [
    [24, 40],
    [27, 60],
    [30, 80],
    [35, 132],
  ],
  shoulderRadius: 12,
  elbowRadius: 7,
  hipRadius: 15,
  kneeRadius: 9,
};

const sturdy: BodyJoints = {
  shoulder: [36, 32],
  elbow: [49, 70],
  wrist: [59, 102],
  hip: [18, 122],
  knee: [27, 164],
  ankle: [36, 213],
  crotch: 132,
  handLength: 35,
  besideArm: [
    [29, 44],
    [31, 60],
    [35, 78],
    [37, 95],
    [42, 135],
  ],
  shoulderRadius: 14,
  elbowRadius: 9,
  hipRadius: 18,
  kneeRadius: 12,
};

const large: BodyJoints = {
  shoulder: [44, 34],
  elbow: [57, 72],
  wrist: [67, 105],
  hip: [21, 122],
  knee: [30, 166],
  ankle: [40, 214],
  crotch: 132,
  handLength: 39,
  besideArm: [
    [33, 46],
    [35, 60],
    [38, 78],
    [40, 95],
    [47, 145],
  ],
  shoulderRadius: 16,
  elbowRadius: 12,
  hipRadius: 21,
  kneeRadius: 14,
};

const huge: BodyJoints = {
  shoulder: [57, 38],
  elbow: [72, 75],
  wrist: [81, 108],
  hip: [26, 124],
  knee: [38, 170],
  ankle: [46, 216],
  crotch: 134,
  handLength: 45,
  besideArm: [
    [42, 46],
    [40, 62],
    [44, 80],
    [48, 95],
    [58, 150],
  ],
  shoulderRadius: 20,
  elbowRadius: 15,
  hipRadius: 26,
  kneeRadius: 18,
};

const jointsBySize: JointsByTone[] = [
  [slight, slight, slight],
  [{ ...slim, shoulder: [29, 28], elbow: [39, 67], hip: [16, 124], crotch: 132 }, slim, slim],
  [
    {
      ...sturdy,
      elbow: [50, 70],
      hip: [20, 128],
      crotch: 138,
      besideArm: [
        [30, 44],
        [32, 60],
        [37, 78],
        [39, 95],
        [44, 135],
      ],
      kneeRadius: 13,
    },
    { ...sturdy, hip: [19, 125], crotch: 135 },
    sturdy,
  ],
  [
    {
      ...large,
      shoulder: [46, 34],
      elbow: [60, 72],
      wrist: [69, 104],
      hip: [24, 134],
      crotch: 144,
      besideArm: [
        [38, 46],
        [40, 62],
        [47, 76],
        [50, 92],
        [53, 145],
      ],
    },
    { ...large, elbow: [58, 72], hip: [22, 127], crotch: 137 },
    large,
  ],
  [
    {
      ...huge,
      shoulder: [66, 38],
      elbow: [80, 73],
      wrist: [87, 107],
      hip: [34, 144],
      knee: [46, 178],
      ankle: [51, 216],
      crotch: 152,
      handLength: 41,
      besideArm: [
        [51, 46],
        [54, 62],
        [64, 82],
        [67, 105],
        [72, 150],
      ],
      hipRadius: 30,
      kneeRadius: 20,
    },
    {
      ...huge,
      shoulder: [59, 38],
      elbow: [75, 74],
      hip: [29, 130],
      knee: [40, 172],
      crotch: 142,
      besideArm: [
        [46, 46],
        [44, 62],
        [51, 80],
        [56, 95],
        [62, 150],
      ],
    },
    huge,
  ],
];

// How far the middle of the neck is from the left of each picture, by size and then by tone.
const necksAcross = [
  [46.5, 51, 52.5, 53.5, 56.5],
  [57.5, 59, 57.5, 59.5, 59],
  [69.5, 71.5, 70, 69, 70],
  [85, 82.5, 82, 82, 83.5],
  [112, 107, 102, 101, 102],
];

export function findBodyJoints({ size, tone }: Physique): BodyJoints {
  return jointsBySize[size][Math.min(2, tone)];
}

export function findNeckAcross({ size, tone }: Physique): number {
  return necksAcross[size][tone];
}
