import { listFramesOfPose } from "@/client/ui/in-game/fighter-generations/drawn-2d/choose-fighter-frame";
import { hasOriginalPicture } from "@/client/ui/in-game/fighter-generations/drawn-2d/original-game/original-game";
import type { DrawnGeneration } from "@/client/ui/in-game/fighter-generations/drawn-2d/read-drawn-sprite";
import { readFighterSprite } from "@/client/ui/in-game/fighter-generations/read-fighter-sprite";
import type { FighterPose } from "@/shared-types/game/fight-recording";
import type {
  BlenderFighter,
  FighterBody,
  FighterGeneration,
  FighterLook,
  PhysiqueStep,
} from "@/shared-types/game/fighter-look";

// Which of the things a fighter does in a fight each 2D generation has its own art for.

// In the order they are shown.
export const stanceNames: Record<FighterPose, string> = {
  standing: "Standing",
  walking: "Walking",
  running: "Running",
  "backing-away": "Backing away",
  "punch-wind-up": "Winding up a punch",
  punching: "Punching",
  "kick-wind-up": "Winding up a kick",
  kicking: "Kicking",
  defending: "Covering up",
  blocking: "Blocking",
  dodging: "Dodging",
  "taking-hit": "Taking a hit",
  stunned: "Stunned",
  roaring: "Roaring",
  flinching: "Flinching",
  recovering: "Recovering",
  "feeling-sick": "Feeling sick",
  "being-sick": "Being sick",
  "knocked-out": "Knocked out",
  victorious: "Celebrating",
};

export const stances = Object.keys(stanceNames) as FighterPose[];

// The lowest, the middle and the highest of strength and of fitness.
export const shownSteps: PhysiqueStep[] = [1, 3, 5];

export const shownBodies: FighterBody[] = shownSteps.flatMap((strength) =>
  shownSteps.map((fitness): FighterBody => `strength-${strength}-fitness-${fitness}`),
);

export function createLabLook(
  generation: FighterGeneration,
  body: FighterBody,
  character: BlenderFighter = "jessy",
): FighterLook {
  const pieces = { face: "young", hair: "shaved", shorts: "fitted", wraps: "none" } as const;
  return { generation, body, character, ...pieces };
}

export function hasStanceArt(look: FighterLook, stance: FighterPose): boolean {
  if (look.generation === "original-game") return hasOriginalPicture(look.body, stance);
  return listFramesOfPose(stance).every(
    (frame) => readFighterSprite(look, frame).missingArt === null,
  );
}

export function countStanceArt(generation: DrawnGeneration, bodies: FighterBody[]): number {
  return bodies.reduce((total, body) => {
    const look = createLabLook(generation, body);
    return total + stances.filter((stance) => hasStanceArt(look, stance)).length;
  }, 0);
}
