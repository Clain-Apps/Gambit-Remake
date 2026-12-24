import { GamePicture } from "@/client/ui/game-picture";
import { isAnyBodyPortrait } from "@/shared-game-rules/fighter-physique";
import type { FighterPortrait } from "@/shared-types/game/portrait";
import { fighterFaces, type FighterTemper } from "./fighter-pictures";
import { readSpiritExpression } from "./jointed-fighter/choose-head-expression";
import { findHead } from "./jointed-fighter/jointed-fighter-pictures";

// From no spirit at all to the most there is.
const tempersBySpirit: FighterTemper[] = [
  "scared",
  "worried",
  "neutral",
  "neutral",
  "confident",
  "amped",
];

// A fighter's face during a fight, which shows how much spirit they have left.
export function FighterFace({
  portrait,
  spirit,
  className,
}: {
  portrait: FighterPortrait;
  spirit: number;
  className?: string;
}) {
  const temper = readTemper(spirit);
  return (
    <GamePicture
      image={
        isAnyBodyPortrait(portrait)
          ? findHead(portrait, readSpiritExpression(spirit))
          : fighterFaces[portrait][temper]
      }
      alt={`Looks ${temper}`}
      className={className}
    />
  );
}

export function readTemper(spirit: number): FighterTemper {
  const step = Math.min(tempersBySpirit.length - 1, Math.max(0, Math.round(spirit)));
  return tempersBySpirit[step];
}
