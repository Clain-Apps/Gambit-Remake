import { GamePicture } from "@/client/ui/game-picture";
import type { FighterPortrait } from "@/shared-types/game/portrait";
import { fighterFaces } from "./fighter-pictures";
import { MissingArtLabel } from "./missing-art-label";

type FighterTemper = "scared" | "worried" | "neutral" | "confident" | "amped";

// From no spirit at all to the most there is.
const tempersBySpirit: FighterTemper[] = [
  "scared",
  "worried",
  "neutral",
  "neutral",
  "confident",
  "amped",
];

// A fighter's face during a fight, which should show how much spirit they have left. Only the neutral
// face has been painted, so it stands in for the others.
export function FighterFace({ portrait, spirit }: { portrait: FighterPortrait; spirit: number }) {
  const temper = readTemper(spirit);
  return (
    <figure>
      <GamePicture image={fighterFaces[portrait]} alt={`Feels ${temper}`} />
      {temper !== "neutral" && <MissingArtLabel>No art yet: {temper} face</MissingArtLabel>}
    </figure>
  );
}

export function readTemper(spirit: number): FighterTemper {
  const step = Math.min(tempersBySpirit.length - 1, Math.max(0, Math.round(spirit)));
  return tempersBySpirit[step];
}
