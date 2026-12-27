import type { BodyJoints, Point } from "./body-joints";

// Cuts the picture of a body into parts at its joints. Every part is a few shapes that together cover
// it, in the measurements of body-joints.ts, and overlaps its neighbour in a circle around the joint.

export type PartName = "chest" | "upperArm" | "forearm" | "thigh" | "shin" | "foot";
export type Shape = readonly Point[];

const beyondPicture = 400;
const ankleRadius = 9;

export function cutBody(joints: BodyJoints): Record<PartName, Shape[]> {
  const { shoulder, elbow, wrist, hip, knee, ankle, crotch, handLength, besideArm } = joints;
  const { shoulderRadius, elbowRadius, hipRadius, kneeRadius } = joints;
  const shoulderEdge: Point = [shoulder[0] - shoulderRadius * 0.6, 0];
  const besideHand = besideArm[besideArm.length - 1][0];
  const underHand = wrist[1] + handLength;

  const arm: Shape = [
    shoulderEdge,
    [beyondPicture, 0],
    [beyondPicture, underHand],
    [besideHand, underHand],
    ...besideArm.toReversed(),
  ];
  const leg: Shape = [
    [0, hip[1]],
    [besideHand, hip[1]],
    [besideHand, underHand],
    [beyondPicture, underHand],
    [beyondPicture, beyondPicture],
    [0, beyondPicture],
  ];
  const belowKnee = cutAcross(leg, knee, hip, ankle);
  const chestSide: Shape = [
    shoulderEdge,
    ...besideArm.filter(([, down]) => down < hip[1]),
    [besideHand, hip[1]],
  ];

  return {
    chest: [
      [...chestSide, [0, crotch], ...chestSide.toReversed().map(mirror)],
      drawCircle(shoulder, shoulderRadius),
      drawCircle(mirror(shoulder), shoulderRadius),
    ],
    upperArm: [
      cutAcross(arm, elbow, wrist, shoulder),
      drawCircle(shoulder, shoulderRadius),
      drawCircle(elbow, elbowRadius),
    ],
    forearm: [cutAcross(arm, elbow, shoulder, wrist), drawCircle(elbow, elbowRadius)],
    thigh: [
      cutAcross(leg, knee, ankle, hip),
      drawCircle(hip, hipRadius),
      drawCircle(knee, kneeRadius),
    ],
    shin: [
      cutAcross(belowKnee, ankle, [ankle[0], beyondPicture], [ankle[0], 0]),
      drawCircle(knee, kneeRadius),
    ],
    foot: [
      cutAcross(leg, ankle, [ankle[0], 0], [ankle[0], beyondPicture]),
      drawCircle(ankle, ankleRadius),
    ],
  };
}

export function mirror([across, down]: Point): Point {
  return [-across, down];
}

// The part of a shape on the far side of a joint, cut straight across the way from one point to another.
function cutAcross(shape: Shape, joint: Point, from: Point, to: Point): Shape {
  function measurePast([across, down]: Point): number {
    return (across - joint[0]) * (to[0] - from[0]) + (down - joint[1]) * (to[1] - from[1]);
  }

  return shape.flatMap((corner, index) => {
    const next = shape[(index + 1) % shape.length];
    const past = measurePast(corner);
    const nextPast = measurePast(next);
    const kept = past >= 0 ? [corner] : [];
    if (past >= 0 === nextPast >= 0) return kept;
    const share = past / (past - nextPast);
    const crossing: Point = [
      corner[0] + (next[0] - corner[0]) * share,
      corner[1] + (next[1] - corner[1]) * share,
    ];
    return [...kept, crossing];
  });
}

// Goes the same way round as the other shapes. Otherwise a canvas would leave out what they share.
function drawCircle([across, down]: Point, radius: number): Shape {
  return Array.from({ length: 20 }, (_, index): Point => {
    const angle = (index / 20) * Math.PI * 2;
    return [across + Math.cos(angle) * radius, down + Math.sin(angle) * radius];
  });
}
