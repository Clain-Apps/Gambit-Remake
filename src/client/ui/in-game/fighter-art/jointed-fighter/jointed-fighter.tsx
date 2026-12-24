import { useId } from "react";
import type { GameImage } from "@/client/asset-preloading/game-image";
import type { Physique } from "@/shared-types/game/fighter";
import type { FighterFrame } from "../fighter-frames";
import { findJointedBody } from "./jointed-fighter-pictures";
import { findJointedLayout } from "./find-jointed-layout";
import type { PlacedBodyPart } from "./lay-out-jointed-fighter";

// A head on a body that bends at its joints, inside an SVG. He faces right, stands on the origin, and is
// one unit tall.
export function JointedFighter({
  physique,
  head,
  frame,
}: {
  physique: Physique;
  head: GameImage;
  frame: FighterFrame;
}) {
  const layout = findJointedLayout(physique, frame);
  const body = findJointedBody(physique);
  return (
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
  );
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
