import type { GameImage } from "@/client/asset-preloading/game-image";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import type { FighterExpression, readTemper } from "../fighter-art/fighter-expressions";
import { findAshFace } from "./drawn-2d/ash/ash";
import { findBaldManFace } from "./drawn-2d/bald-man/bald-man";
import { isModelGeneration, readModelName } from "./model-3d/model-files";
import { ModelPortrait } from "./model-3d/model-sprite";
import { findOriginalPortrait } from "./drawn-2d/original-game/original-game";
import { findPaintedManFace } from "./drawn-2d/painted-men/painted-men";
import { findRookHead } from "./drawn-2d/rook/rook";
import { chooseStickColour } from "./drawn-2d/stick-figure/stick-figure-sprite";

export type EarlierLook = FighterLook & {
  generation: Exclude<FighterLook["generation"], "layered">;
};

// The face of a fighter whose generation is not put together from layers.
export function GenerationPortrait({
  look,
  expression,
  className,
}: {
  look: EarlierLook;
  expression: FighterExpression;
  className?: string;
}) {
  if (isModelGeneration(look.generation)) {
    return (
      <ModelPortrait
        modelName={readModelName(look)!}
        body={look.body}
        expression={expression}
        className={className}
      />
    );
  }
  if (look.generation === "stick-figure") {
    const colour = chooseStickColour(look);
    return (
      <svg className={className} viewBox="0 0 1 1" aria-hidden="true">
        <circle cx={0.5} cy={0.36} r={0.2} fill={colour} />
        <path d="M0.2 0.95 Q0.5 0.5 0.8 0.95" fill="none" stroke={colour} strokeWidth={0.13} />
      </svg>
    );
  }
  if (look.generation === "original-game") {
    const { image, head } = findOriginalPortrait(look.body);
    const [x, y, size] = head;
    const { src, width, height } = image.attributes;
    return (
      <svg className={className} viewBox={`${x} ${y} ${size} ${size}`} aria-hidden="true">
        <image href={src} width={width} height={height} style={{ imageRendering: "pixelated" }} />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 1 1" aria-hidden="true">
      <image href={findFace(look, expression).attributes.src} width={1} height={1} />
    </svg>
  );
}

const temperFaces: Partial<Record<FighterExpression, ReturnType<typeof readTemper>>> = {
  victory: "amped",
  amped: "amped",
  rampage: "amped",
  focus: "confident",
  confident: "confident",
  pain: "scared",
  scared: "scared",
  worried: "worried",
};

// The painted faces show a temper, and the rest of the generations only have the one.
function findFace({ generation, body }: EarlierLook, expression: FighterExpression): GameImage {
  if (generation === "rook") return findRookHead();
  if (generation === "bald-man") return findBaldManFace(body);
  const temper = temperFaces[expression];
  return generation === "ash"
    ? findAshFace(temper ?? "neutral")
    : findPaintedManFace(body, temper ?? "neutral");
}
