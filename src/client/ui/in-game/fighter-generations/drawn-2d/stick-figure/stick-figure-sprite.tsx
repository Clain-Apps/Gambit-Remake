import type { FighterPose, RecordedFighter } from "@/shared-types/game/fight-recording";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import type { FighterFrame } from "../../../fighter-art/fighter-frames";
import type { FighterSprite } from "../../fighter-sprite";
import { StickFigure } from "./stick-figure";
import { readJoints, type Joints } from "./stick-figure-poses";

const drawnHeight = 90;
const settledMilliseconds = 1000;

const framePoses: Partial<Record<FighterFrame, FighterPose>> = {
  "walk-1": "walking",
  "walk-2": "walking",
  "walk-3": "walking",
  "walk-4": "walking",
  "run-1": "running",
  "run-2": "running",
  "run-3": "running",
  "run-4": "running",
  punch: "punching",
  uppercut: "punching",
  kick: "kicking",
  "cover-face": "defending",
  block: "blocking",
  "lean-back": "dodging",
  duck: "dodging",
  hit: "taking-hit",
  "hold-head": "stunned",
  disoriented: "stunned",
  "hands-on-knees": "recovering",
  exhausted: "recovering",
  "hold-mouth": "being-sick",
  nauseous: "being-sick",
  "lying-down": "knocked-out",
  "fall-back": "knocked-out",
  "cheer-one-arm": "victorious",
  "cheer-both-arms": "victorious",
};

export function chooseStickColour({ face }: FighterLook): string {
  return face === "young" ? "#ff5fa8" : "#4db8ff";
}

export function readStickFigureSprite(look: FighterLook, frame: FighterFrame): FighterSprite {
  const pose = framePoses[frame] ?? "standing";
  const colour = chooseStickColour(look);
  const joints = readJoints(pose, "standing", settledMilliseconds);
  const fighterAtTime = {
    fighter: { build: "ordinary" } as RecordedFighter,
    pose,
    previousPose: "standing" as const,
    millisecondsInPose: settledMilliseconds,
    facing: "right" as const,
  };
  const isLying = pose === "knocked-out";

  function paint(context: CanvasRenderingContext2D): void {
    function drawLine(width: number, ...names: (keyof Joints)[]): void {
      context.lineWidth = width / drawnHeight;
      context.beginPath();
      for (const name of names) {
        const [across, up] = joints[name];
        context.lineTo(across / drawnHeight, -up / drawnHeight);
      }
      context.stroke();
    }

    context.save();
    context.strokeStyle = context.fillStyle = colour;
    context.lineCap = context.lineJoin = "round";
    drawLine(9, "neck", "backElbow", "backHand");
    drawLine(9, "hip", "backKnee", "backFoot");
    drawLine(15, "neck", "hip");
    drawLine(9, "hip", "frontKnee", "frontFoot");
    drawLine(9, "neck", "frontElbow", "frontHand");
    const [across, up] = joints.head;
    context.beginPath();
    context.arc(across / drawnHeight, -up / drawnHeight, 9.5 / drawnHeight, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  return {
    picture: (
      <g transform={`scale(${1 / drawnHeight})`}>
        <StickFigure fighterAtTime={fighterAtTime} colour={colour} />
      </g>
    ),
    paint,
    images: [],
    box: isLying
      ? { left: -0.72, top: -0.3, width: 1.44, height: 0.3 }
      : { left: -0.4, top: -1.05, width: 0.8, height: 1.05 },
    face: { across: joints.head[0] / drawnHeight, up: joints.head[1] / drawnHeight },
    missingArt: null,
  };
}
