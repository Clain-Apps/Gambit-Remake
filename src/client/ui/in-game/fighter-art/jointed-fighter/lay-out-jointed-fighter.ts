import type { Physique } from "@/shared-types/game/fighter";
import type { FighterFrame } from "../fighter-frames";
import { findBodyJoints, findNeckAcross, type Point } from "./body-joints";
import { cutBody, mirror, type PartName, type Shape } from "./cut-body";
import { jointedPoses } from "./jointed-poses";

// Where every part of a fighter made of a body and a head goes in one frame. The body is a single
// picture, cut at its joints. The results are in shares of the fighter's standing height, measured from
// the point he stands on, with y growing downwards as it does on a screen.

type Matrix = [number, number, number, number, number, number];

export type PlacedBodyPart = {
  // What to show of the picture, as an SVG path in the picture's own pixels.
  outline: string;
  // From the picture's pixels to where it goes.
  matrix: Matrix;
};

export type JointedLayout = {
  // Each from the back to the front.
  behindHead: PlacedBodyPart[];
  inFrontOfHead: PlacedBodyPart[];
  // From a head one unit wide and high to where it goes.
  headMatrix: Matrix;
  face: { across: number; up: number };
  bounds: { left: number; top: number; width: number; height: number };
};

type PlacedPart = {
  shapes: Shape[];
  // The joint it turns around: in the picture, and where that ends up.
  joint: Point;
  at: Point;
  angle: number;
};

// From the package the art came in, where a standing fighter is 917 high.
const bodyShare = 786 / 917;
const headShare = { width: 128 / 917, height: 169 / 917, aboveBody: 131 / 917 };

// In the pixels of the body's picture.
const neckBase = 14;
const waist = 96;
const footLength = 28;
const toeLength = 24;
const heelLength = 9;

// How far in front of him a fighter's blow ends, however long his arms and legs are.
const reachOfBlow = 0.42;
const roomAround = 0.06;

export function layOutJointedFighter(
  physique: Physique,
  frame: FighterFrame,
  pictureHeight: number,
): JointedLayout {
  const joints = findBodyJoints(physique);
  const neckAcross = findNeckAcross(physique);
  const partShapes = cutBody(joints);
  const pose = jointedPoses[frame];
  const share = bodyShare / pictureHeight;
  const { shoulder, elbow, wrist, hip, knee, ankle } = joints;

  // Everything is placed around the hips first, and then moved to stand on the floor.
  function placeOnChest([across, down]: Point): Point {
    return turn([across, down - hip[1]], pose.lean);
  }

  // The arm on the left of the picture is behind him, and the one on the right in front.
  function placeArm(side: "rear" | "front") {
    const [upperAngle, lowerAngle] = side === "rear" ? pose.rearArm : pose.frontArm;
    const toSide = side === "rear" ? mirror : keep;
    const [start, middle, end] = [shoulder, elbow, wrist].map(toSide);
    const shoulderAt = placeOnChest(start);
    const upper = placeBone("upperArm", start, middle, shoulderAt, upperAngle, toSide);
    const lower = placeBone("forearm", middle, end, upper.endsAt, lowerAngle, toSide);
    const fist = add(lower.endsAt, pointAlong(lowerAngle, joints.handLength));
    return { parts: [upper.part, lower.part], tip: fist, ends: [upper.endsAt, fist] };
  }

  // Both are the leg on the right of the picture, whose boot points forward.
  function placeLeg(side: "rear" | "front") {
    const [upperAngle, lowerAngle] = side === "rear" ? pose.rearLeg : pose.frontLeg;
    const hipAt = turn([side === "rear" ? -hip[0] : hip[0], 0], pose.lean / 2);
    const upper = placeBone("thigh", hip, knee, hipAt, upperAngle);
    const lower = placeBone("shin", knee, ankle, upper.endsAt, lowerAngle);
    const isLoose = pose.loosenedFeet === "both" || pose.loosenedFeet === side;
    const footAngle = isLoose ? lower.part.angle : 0;
    const foot = { shapes: partShapes.foot, joint: ankle, at: lower.endsAt, angle: footAngle };
    const toe = add(lower.endsAt, turn([toeLength, footLength], footAngle));
    const heel = add(lower.endsAt, turn([-heelLength, footLength], footAngle));
    const underKnee = add(upper.endsAt, [0, joints.kneeRadius]);
    return { parts: [foot, lower.part, upper.part], tip: heel, ends: [toe, heel, underKnee] };
  }

  function placeBone(
    name: PartName,
    joint: Point,
    nextJoint: Point,
    at: Point,
    angle: number,
    toSide: (point: Point) => Point = keep,
  ): { part: PlacedPart; endsAt: Point } {
    const bone: Point = [nextJoint[0] - joint[0], nextJoint[1] - joint[1]];
    const restingAngle = toDegrees(Math.atan2(bone[0], bone[1]));
    const shapes = partShapes[name].map((shape) => shape.map(toSide));
    return {
      part: { shapes, joint, at, angle: restingAngle - angle },
      endsAt: add(at, pointAlong(angle, Math.hypot(...bone))),
    };
  }

  const rearLeg = placeLeg("rear");
  const frontLeg = placeLeg("front");
  const rearArm = placeArm("rear");
  const frontArm = placeArm("front");
  const chest: PlacedPart = {
    shapes: partShapes.chest,
    joint: [0, hip[1]],
    at: [0, 0],
    angle: pose.lean,
  };

  const headAngle = pose.lean * 0.55 + (pose.headTilt ?? 0);
  const head = {
    width: headShare.width / share,
    height: headShare.height / share,
    top: -headShare.aboveBody / share - neckBase,
  };
  function placeOnHead(across: number, down: number): Point {
    const onHead: Point = [(across - 0.5) * head.width, head.top + down * head.height];
    return add(placeOnChest([0, neckBase]), turn(onHead, headAngle));
  }

  const chestCorners = [keep, mirror].flatMap((toSide) => [
    placeOnChest(toSide([shoulder[0] + joints.shoulderRadius, shoulder[1]])),
    placeOnChest(toSide([joints.besideArm[1][0], waist])),
  ]);
  const headCorners = [placeOnHead(0, 0), placeOnHead(1, 0), placeOnHead(0, 1), placeOnHead(1, 1)];
  const limbEnds = [rearLeg, frontLeg, rearArm, frontArm].flatMap(({ ends }) => ends);
  const outermost = [...limbEnds, ...chestCorners, ...headCorners];
  const floor = Math.max(...outermost.map(([, down]) => down));
  const standsAt = findWhereHeStands();

  function findWhereHeStands(): number {
    if (pose.strikesWith === "frontArm") return frontArm.tip[0] - reachOfBlow / share;
    if (pose.strikesWith === "frontLeg") return frontLeg.tip[0] - reachOfBlow / share;
    if (pose.isFallen) return (headCorners[0][0] + frontLeg.tip[0]) / 2;
    return (rearLeg.tip[0] + frontLeg.tip[0]) / 2;
  }

  function toFloor([across, down]: Point): Point {
    return [(across - standsAt) * share, (down - floor) * share];
  }

  function finishPart({ shapes, joint, at, angle }: PlacedPart): PlacedBodyPart {
    const [across, down] = toFloor(at);
    const [cosineAcross, sineDown] = turn([share, 0], angle);
    const [jointAcross, jointDown] = turn(
      [(joint[0] + neckAcross) * share, joint[1] * share],
      angle,
    );
    return {
      outline: shapes.map((shape) => drawOutline(shape, neckAcross)).join(""),
      matrix: [
        cosineAcross,
        sineDown,
        -sineDown,
        cosineAcross,
        across - jointAcross,
        down - jointDown,
      ],
    };
  }

  const [topLeft, topRight, bottomLeft] = headCorners.map(toFloor);
  const face = toFloor(placeOnHead(0.5, 0.6));
  const across = outermost.map((point) => toFloor(point)[0]);
  const left = Math.min(...across) - roomAround;
  const top = Math.min(...outermost.map((point) => toFloor(point)[1]));

  const legs = [...rearLeg.parts, ...frontLeg.parts];

  return {
    ...(pose.isRearArmBehind
      ? {
          behindHead: [...legs, ...rearArm.parts, chest].map(finishPart),
          inFrontOfHead: frontArm.parts.map(finishPart),
        }
      : {
          behindHead: [...legs, chest].map(finishPart),
          inFrontOfHead: [...rearArm.parts, ...frontArm.parts].map(finishPart),
        }),
    headMatrix: [
      topRight[0] - topLeft[0],
      topRight[1] - topLeft[1],
      bottomLeft[0] - topLeft[0],
      bottomLeft[1] - topLeft[1],
      topLeft[0],
      topLeft[1],
    ],
    face: { across: face[0], up: -face[1] },
    bounds: { left, top, width: Math.max(...across) + roomAround - left, height: -top },
  };
}

function drawOutline(shape: Shape, neckAcross: number): string {
  const corners = shape.map(
    ([across, down]) => `${(across + neckAcross).toFixed(1)} ${down.toFixed(1)}`,
  );
  return `M${corners.join("L")}Z`;
}

function keep(point: Point): Point {
  return point;
}

function add(one: Point, other: Point): Point {
  return [one[0] + other[0], one[1] + other[1]];
}

// Clockwise on the screen.
function turn([across, down]: Point, degrees: number): Point {
  const angle = (degrees * Math.PI) / 180;
  return [
    across * Math.cos(angle) - down * Math.sin(angle),
    across * Math.sin(angle) + down * Math.cos(angle),
  ];
}

// The angles of jointed-poses.ts: 0 is straight down, and 90 forward.
function pointAlong(degrees: number, length: number): Point {
  return turn([0, length], -degrees);
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}
