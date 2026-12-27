import type { FighterLook } from "@/shared-types/game/fighter-look";
import { GenerationPortrait } from "../fighter-generations/generation-portrait";
import type { FighterExpression } from "./fighter-expressions";
import { FighterLayers } from "./fighter-layers";
import { freshCondition, pictureFighter } from "./picture-fighter";

// Head and shoulders, with room for the tallest haircut.
const portraitArea = "384 18 290 290";
const layersInPortrait = /^(bodies|heads|hair)\//;

// The same fighter as in the arena, close up.
export function FighterPortrait({
  look,
  expression = "neutral",
  className,
}: {
  look: FighterLook;
  expression?: FighterExpression;
  className?: string;
}) {
  const { generation } = look;
  if (generation !== "layered") {
    const earlierLook = { ...look, generation };
    return <GenerationPortrait look={earlierLook} expression={expression} className={className} />;
  }
  const { layers } = pictureFighter(look, "stand-tall", { ...freshCondition, expression });
  return (
    <svg className={className} viewBox={portraitArea} aria-hidden="true">
      <FighterLayers layers={layers.filter(({ name }) => layersInPortrait.test(name))} />
    </svg>
  );
}
