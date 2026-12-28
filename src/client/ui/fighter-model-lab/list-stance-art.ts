import { listFramesOfPose } from "@/client/ui/in-game/fight-arena/choose-fighter-frame";
import { hasOriginalPicture } from "@/client/ui/in-game/fighter-generations/original-game/original-game";
import { readFighterSprite } from "@/client/ui/in-game/fighter-generations/read-fighter-sprite";
import type { FighterPose } from "@/shared-types/game/fight-recording";
import type {
  FighterBody,
  FighterGeneration,
  FighterLook,
  PhysiqueStep,
} from "@/shared-types/game/fighter-look";

// Which of the things a fighter does in a fight each generation has its own art for.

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
  flinching: "Flinching",
  recovering: "Recovering",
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

export function createLabLook(generation: FighterGeneration, body: FighterBody): FighterLook {
  return { generation, body, face: "young", hair: "shaved", shorts: "fitted", wraps: "none" };
}

export function hasStanceArt(look: FighterLook, stance: FighterPose): boolean {
  if (look.generation === "original-game") return hasOriginalPicture(look.body, stance);
  // Drawn by code or posed from one model, so there is nothing they cannot do.
  if (look.generation === "blender-model") return true;
  return listFramesOfPose(stance).every(
    (frame) => readFighterSprite(look, frame).missingArt === null,
  );
}

export function countStanceArt(generation: FighterGeneration, bodies: FighterBody[]): number {
  return bodies.reduce((total, body) => {
    const look = createLabLook(generation, body);
    return total + stances.filter((stance) => hasStanceArt(look, stance)).length;
  }, 0);
}
