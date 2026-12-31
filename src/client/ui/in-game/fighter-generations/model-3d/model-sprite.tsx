import { useEffect, useState } from "react";
import { freshCondition, type VisibleCondition } from "../../fighter-art/picture-fighter";
import type { FighterFrame } from "../../fighter-art/fighter-frames";
import type { FighterExpression } from "../../fighter-art/fighter-expressions";
import type { FighterBody } from "@/shared-types/game/fighter-look";
import type { FighterSprite } from "../fighter-sprite";
import { modelHeightMetres, type ModelView } from "./fighter-model";
import { loadFighterModel, readFighterModel } from "./load-fighter-model";
import type { ModelName } from "./model-files";
import { modelFace, modelPictureArea as wholeArea } from "./model-measurements";

// A still of the 3D fighter, for everywhere outside the arena.

const stillPixelsPerMetre = 340;

// Areas of the model, in standing heights with y growing downwards.
const headArea = { left: -0.07, top: -1.02, width: 0.22, height: 0.22 };

const frameClips: Partial<Record<FighterFrame, [name: string, seconds: number]>> = {
  "stand-tall": ["stand", 0],
  punch: ["punch", 0.28],
  kick: ["kick", 0.62],
  "cover-face": ["cover-up", 0.6],
  block: ["block", 0.4],
  "lean-back": ["dodge", 0.4],
  duck: ["dodge", 0.4],
  hit: ["take-hit", 0.35],
  "hands-on-knees": ["rest", 0],
  exhausted: ["exhausted", 0],
  "hold-mouth": ["be-sick", 0.1],
  nauseous: ["be-sick", 0.1],
  "hold-head": ["hallucinate", 0.5],
  disoriented: ["hallucinate", 1.4],
  "hold-ribs": ["hurt", 0.5],
  "hurt-ribs": ["hurt", 1.4],
  rampage: ["rampage-roar", 0.2],
  "fall-to-knees": ["knocked-out", 0.35],
  "fall-back": ["knocked-out", 0.6],
  "lying-down": ["knocked-out", 1.8],
  "cheer-one-arm": ["victory", 1.2],
  "cheer-both-arms": ["victory", 1.2],
};

type Area = typeof wholeArea;

export function describeModelArea({ left, top, width, height }: Area): ModelView["area"] {
  return {
    left: left * modelHeightMetres,
    right: (left + width) * modelHeightMetres,
    top: -top * modelHeightMetres,
    bottom: -(top + height) * modelHeightMetres,
  };
}

function describeStill(
  body: FighterBody,
  frame: FighterFrame,
  { expression, sweat, isBruised, wasAssaulted }: VisibleCondition,
  area: Area,
): ModelView {
  const [name, seconds] = frameClips[frame] ?? ["guard", 0];
  return {
    body,
    expression,
    sweat,
    isBruised,
    wasAssaulted,
    clips: [{ name, seconds, weight: 1 }],
    facing: "right",
    turnedToCamera: name === "victory" ? 1 : 0,
    area: describeModelArea(area),
    width: Math.round(area.width * modelHeightMetres * stillPixelsPerMetre),
    height: Math.round(area.height * modelHeightMetres * stillPixelsPerMetre),
  };
}

export function createModelSprite(
  modelName: ModelName,
  body: FighterBody,
  frame: FighterFrame,
  condition: VisibleCondition = freshCondition,
): FighterSprite {
  const view = describeStill(body, frame, condition, wholeArea);
  const isLying = frame === "lying-down";
  return {
    picture: <ModelStill modelName={modelName} view={view} area={wholeArea} />,
    paint(context) {
      const model = readFighterModel(modelName);
      if (model === null) {
        // Ready for a later picture.
        void loadFighterModel(modelName).catch(() => undefined);
        return;
      }
      const { left, top, width, height } = wholeArea;
      context.drawImage(model.render(view), left, top, width, height);
    },
    images: [],
    box: isLying
      ? { left: -0.85, top: -0.3, width: 1.3, height: 0.3 }
      : { left: -0.35, top: -1, width: 0.75, height: 1 },
    face: isLying ? { across: -0.7, up: 0.1 } : modelFace,
    missingArt: null,
  };
}

export function ModelPortrait({
  modelName,
  body,
  expression,
  className,
}: {
  modelName: ModelName;
  body: FighterBody;
  expression: FighterExpression;
  className?: string;
}) {
  const view = describeStill(body, "stand-tall", { ...freshCondition, expression }, headArea);
  return (
    <svg className={className} viewBox="0 0 1 1" aria-hidden="true">
      <ModelStill
        modelName={modelName}
        view={{ ...view, width: 192, height: 192 }}
        area={{ left: 0, top: 0, width: 1, height: 1 }}
      />
    </svg>
  );
}

// Every still is drawn once and then kept.
const stills = new Map<string, string>();

function ModelStill({
  modelName,
  view,
  area,
}: {
  modelName: ModelName;
  view: ModelView;
  area: Area;
}) {
  const key = JSON.stringify([modelName, view]);
  const [drawn, setDrawn] = useState<{ key: string; address: string } | null>(null);

  useEffect(() => {
    let isWatching = true;
    loadFighterModel(modelName).then(
      (model) => {
        const address = stills.get(key) ?? model.render(JSON.parse(key)[1]).toDataURL();
        stills.set(key, address);
        if (isWatching) setDrawn({ key, address });
      },
      () => undefined,
    );
    return () => {
      isWatching = false;
    };
  }, [modelName, key]);

  const address = drawn?.key === key ? drawn.address : stills.get(key);
  if (address === undefined) return null;
  const { left, top, width, height } = area;
  return <image href={address} x={left} y={top} width={width} height={height} />;
}
