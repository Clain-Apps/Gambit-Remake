import type { GameImage } from "@/client/asset-preloading/game-image";
import { isAnyBodyPortrait } from "@/shared-game-rules/fighter-physique";
import type { FighterIdentity, Physique } from "@/shared-types/game/fighter";
import type { FighterPortrait } from "@/shared-types/game/portrait";
import { fighterBodies } from "./fighter-pictures";
import { findFighterPortrait } from "./find-fighter-portrait";
import { findJointedBody, listHeads } from "./jointed-fighter/jointed-fighter-pictures";

// All it takes to draw a fighter: who they are, and the body they have.
export type FighterLook = { portrait: FighterPortrait; physique: Physique };

const averagePhysique: Physique = { size: 2, tone: 2 };

export function findFighterLook(
  fighterId: string,
  identity: Pick<FighterIdentity, "portrait" | "physique"> | undefined,
): FighterLook {
  return {
    portrait: findFighterPortrait(fighterId, identity?.portrait),
    physique: identity?.physique ?? averagePhysique,
  };
}

// The same for everybody who is drawn with the same pictures.
export function nameLook({ portrait, physique }: FighterLook): string {
  return isAnyBodyPortrait(portrait) ? `${portrait} ${physique.size} ${physique.tone}` : portrait;
}

export function listPicturesOfLook({ portrait, physique }: FighterLook): GameImage[] {
  return isAnyBodyPortrait(portrait)
    ? [findJointedBody(physique), ...listHeads(portrait)]
    : Object.values(fighterBodies[portrait]);
}
