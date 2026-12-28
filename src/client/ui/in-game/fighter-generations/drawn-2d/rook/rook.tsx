import { useId } from "react";
import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import type { FighterFrame } from "../../../fighter-art/fighter-frames";
import type { VisibleCondition } from "../../../fighter-art/picture-fighter";
import type { FighterSprite } from "../../fighter-sprite";
import { readPaintedFrame, type PaintedFrame } from "../painted-men/painted-frames";
import { readBodySteps } from "../../read-body-steps";
import type { Physique } from "./body-joints";
import { layOutJointedFighter, type PlacedBodyPart } from "./lay-out-jointed-fighter";

// Rook: one head, which follows his spirit, on a body that bends at its joints. There are 25 bodies,
// one for every strength and fitness.
const bodySources = import.meta.glob<StaticImageData>("./bodies/*.webp", {
  eager: true,
  import: "default",
});
const headSources = import.meta.glob<StaticImageData>("./heads/*.webp", {
  eager: true,
  import: "default",
});

const headExpressions = [
  "spirit-0",
  "spirit-1",
  "spirit-2",
  "spirit-3",
  "spirit-4",
  "spirit-5",
  "rampaging",
  "flinching",
] as const;
type HeadExpression = (typeof headExpressions)[number];

const calmSpirit = 2;
const highestSpirit = 5;
const painfulFrames: PaintedFrame[] = ["hit", "fall-to-knees", "fall-back", "lying-down"];

const steps = [0, 1, 2, 3, 4];

// By size and then by tone.
const bodies = steps.map((size) =>
  steps.map((tone) =>
    registerImage({
      source: bodySources[`./bodies/size-${size + 1}-tone-${tone + 1}.webp`],
      neededFor: "game-start",
      isReadyMade: true,
    }),
  ),
);

const heads = new Map(
  headExpressions.map((expression) => [
    expression,
    registerImage({
      source: headSources[`./heads/head-${expression}.webp`],
      neededFor: expression === `spirit-${calmSpirit}` ? "game-start" : "in-game",
      isReadyMade: true,
    }),
  ]),
);

export function findRookHead(spirit: number = calmSpirit): GameImage {
  const step = Math.min(highestSpirit, Math.max(0, Math.round(spirit)));
  return heads.get(`spirit-${step}` as HeadExpression)!;
}

export function readRookSprite(
  { body: fighterBody }: FighterLook,
  frame: FighterFrame,
  _condition: VisibleCondition,
  spirit?: number,
): FighterSprite {
  const { strength, fitness } = readBodySteps(fighterBody);
  const physique: Physique = { size: strength - 1, tone: fitness - 1 };
  const painted = readPaintedFrame(frame);
  const body = bodies[physique.size][physique.tone];
  const head = chooseHead(painted, spirit);
  const layout = layOutJointedFighter(physique, painted, body.attributes.height);

  return {
    picture: (
      <>
        <BodyParts parts={layout.behindHead} body={body} />
        <image
          href={head.attributes.src}
          width={1}
          height={1}
          preserveAspectRatio="none"
          transform={`matrix(${layout.headMatrix.join(" ")})`}
        />
        <BodyParts parts={layout.inFrontOfHead} body={body} />
      </>
    ),
    paint(context, findPicture) {
      const bodyPicture = findPicture(body);
      const headPicture = findPicture(head);
      if (bodyPicture === undefined || headPicture === undefined) return;

      function drawPart(picture: HTMLImageElement, { outline, matrix }: PlacedBodyPart): void {
        context.save();
        context.transform(...matrix);
        context.clip(new Path2D(outline));
        context.drawImage(picture, 0, 0);
        context.restore();
      }

      layout.behindHead.forEach((part) => drawPart(bodyPicture, part));
      context.save();
      context.transform(...layout.headMatrix);
      context.drawImage(headPicture, 0, 0, 1, 1);
      context.restore();
      layout.inFrontOfHead.forEach((part) => drawPart(bodyPicture, part));
    },
    images: [body, ...heads.values()],
    box: layout.bounds,
    face: layout.face,
    missingArt: null,
  };
}

// A blow or a rampage shows for as long as it lasts. After that the face follows the spirit again.
function chooseHead(frame: PaintedFrame, spirit?: number): GameImage {
  if (painfulFrames.includes(frame)) return heads.get("flinching")!;
  if (frame === "rampage") return heads.get("rampaging")!;
  return findRookHead(spirit);
}

function BodyParts({ parts, body }: { parts: PlacedBodyPart[]; body: GameImage }) {
  const id = useId();
  const { src, width, height } = body.attributes;
  return parts.map(({ outline, matrix }, index) => (
    <g key={index} transform={`matrix(${matrix.join(" ")})`}>
      <clipPath id={`${id}${index}`}>
        <path d={outline} />
      </clipPath>
      <image href={src} width={width} height={height} clipPath={`url(#${id}${index})`} />
    </g>
  ));
}
